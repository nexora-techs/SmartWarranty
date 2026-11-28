export const VALID_PRODUCT_CATEGORIES = [
  'Electronics',
  'Home Appliances',
  'Computers & Laptops',
  'Mobile & Tablets',
  'Audio & Video',
  'Automotive',
  'Fitness & Sports',
  'Furniture',
  'Other',
];

const KNOWN_SELLERS = [
  { pattern: /\bCroma\b|\bInfiniti\s+Retail\s+Limited\b/i, name: 'Croma' },
  { pattern: /\bReliance\s+Digital\b|\bReliance\s+Retail\b/i, name: 'Reliance Digital' },
  { pattern: /\bAmazon(?:\.in|\s+Retail|\s+Seller)?\b/i, name: 'Amazon' },
  { pattern: /\bFlipkart\b/i, name: 'Flipkart' },
  { pattern: /\bVijay\s+Sales\b/i, name: 'Vijay Sales' },
  { pattern: /\bApple\s+(?:Store|Retail|India)\b/i, name: 'Apple Store' },
  { pattern: /\bSamsung\s+(?:Smart\s*Plaza|India|Online)\b/i, name: 'Samsung Store' },
  { pattern: /\bDell\s+(?:Exclusive|Direct|India)\b/i, name: 'Dell Store' },
];

const KNOWN_BRANDS = [
  'SAMSUNG', 'LG', 'SONY', 'APPLE', 'WHIRLPOOL', 'DELL', 'HP', 'LENOVO',
  'ASUS', 'ACER', 'MSI', 'BOAT', 'JBL', 'BOSE', 'ONEPLUS', 'XIAOMI',
  'REDMI', 'REALME', 'VIVO', 'OPPO', 'GOOGLE', 'PIXEL', 'VOLTAS', 'DAIKIN',
  'BLUE STAR', 'BOSCH', 'IFB', 'HAIER', 'GODREJ', 'PHILIPS', 'DYSON',
  'CANON', 'NIKON', 'EPSON', 'LOGITECH', 'MI',
];

const CATEGORY_RULES = [
  { category: 'Home Appliances', keywords: /\b(washing\s*machine|\bwm\b|front\s*load|top\s*load|refrigerator|fridge|air\s*conditioner|\bac\b|microwave|oven|dishwasher|geyser|water\s*purifier|vacuum|mixer|grinder|iron)\b/i },
  { category: 'Computers & Laptops', keywords: /\b(laptop|macbook|notebook|ultrabook|desktop|monitor|keyboard|mouse|ssd|router|printer|thinkpad|inspiron|pavilion|ideapad|zenbook|vivobook)\b/i },
  { category: 'Audio & Video', keywords: /\b(tv|television|oled|qled|bravia|soundbar|speaker|headphone|earbuds|airpods|home\s*theatre|projector)\b/i },
  { category: 'Mobile & Tablets', keywords: /\b(iphone|smartphone|handset|ipad|tablet|galaxy\s*s\d+|oneplus|pixel|redmi|realme)\b/i },
  { category: 'Fitness & Sports', keywords: /\b(watch|smartwatch|fitbit|garmin|treadmill|cycle)\b/i },
  { category: 'Automotive', keywords: /\b(car|bike|tyre|dashcam|helmet|battery)\b/i },
  { category: 'Furniture', keywords: /\b(chair|desk|table|sofa|mattress|bed)\b/i },
  { category: 'Electronics', keywords: /\b(camera|charger|adapter|power\s*bank|hard\s*drive|trimmer|console|playstation|xbox)\b/i },
];

export function normalizeCategory(rawCategory) {
  if (!rawCategory) return 'Electronics';
  const exact = VALID_PRODUCT_CATEGORIES.find(
    (c) => c.toLowerCase() === String(rawCategory).trim().toLowerCase()
  );
  if (exact) return exact;
  return inferCategory(String(rawCategory));
}

export function inferCategory(text) {
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.test(text)) {
      return rule.category;
    }
  }
  return 'Other';
}

function titleCaseBrand(brand) {
  if (!brand) return null;
  if (['LG', 'HP', 'MSI', 'JBL', 'IFB', 'MI'].includes(brand.toUpperCase())) {
    return brand.toUpperCase();
  }
  return brand
    .toLowerCase()
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function extractSellerAndProduct(text) {
  let detectedSeller = null;
  let detectedProduct = null;
  let detectedBrand = null;
  let invoiceNumber = null;
  let serialNumber = null;
  let modelNumber = null;

  for (const seller of KNOWN_SELLERS) {
    if (seller.pattern.test(text)) {
      detectedSeller = seller.name;
      break;
    }
  }

  const invMatch = text.match(/(?:Invoice\s*(?:No|Number|#)|Bill\s*(?:No|Number|#)|Tax\s*Invoice\s*No)[\s.:#-]+([A-Z0-9\/\-]{4,30})/i);
  if (invMatch) {
    invoiceNumber = invMatch[1].trim();
  }

  const serialMatch = text.match(/(?:Serial\s*(?:No|Number|#)|S\/N|IMEI(?:\s*No)?)[\s.:#-]+([A-Z0-9\-]{5,30})/i);
  if (serialMatch && !/^(?:SELF-PICKUP|NA|N\/A|NONE|HSN|CODE)$/i.test(serialMatch[1].trim())) {
    serialNumber = serialMatch[1].trim();
  }

  const modelMatch = text.match(/(?:Model\s*(?:No|Number|#)|Part\s*No|SKU)[\s.:#-]+([A-Z0-9\/\-]{3,25})/i);
  if (modelMatch) {
    modelNumber = modelMatch[1].trim();
  }

  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    for (const brand of KNOWN_BRANDS) {
      const brandRegex = new RegExp(`\\b${brand}\\b`, 'i');
      if (brandRegex.test(line)) {
        detectedBrand = titleCaseBrand(brand);
        const cleanedLine = line
          .replace(/^(?:\d+[\.\)]\s*)?(?:[A-Z0-9]{2,12}\s*-\s*)?/i, '')
          .replace(/\s+(?:HSN|SAC|QTY|RATE|TAX|INR|Rs\.?|₹).*$/i, '')
          .trim();

        if (cleanedLine.length >= 4 && cleanedLine.length <= 120) {
          detectedProduct = cleanedLine;
          break;
        }
      }
    }
    if (detectedProduct) break;
  }

  // Classify primarily from the extracted product name first; fall back to body text only if needed
  let category = detectedProduct ? inferCategory(detectedProduct) : 'Other';
  if (category === 'Other') {
    category = inferCategory(text.slice(0, 1500));
  }

  return {
    storeName: detectedSeller,
    productName: detectedProduct,
    brand: detectedBrand,
    category,
    modelNumber,
    serialNumber,
    invoiceNumber,
  };
}