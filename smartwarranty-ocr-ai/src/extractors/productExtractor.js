// Known major retail sellers in India
const KNOWN_SELLERS = [
    'Croma',
    'Reliance Retail',
    'Reliance Digital',
    'Amazon',
    'Flipkart',
    'Vijay Sales',
    'Infiniti Retail Limited'
  ];
  
  // Major electronic brands
  const KNOWN_BRANDS = [
    'SAMSUNG',
    'LG',
    'SONY',
    'APPLE',
    'WHIRLPOOL',
    'DELL',
    'HP',
    'LENOVO',
    'BOAT',
    'VOLTAS'
  ];
  
  export function extractSellerAndProduct(text) {
    let detectedSeller = null;
    let detectedProduct = null;
    let invoiceNumber = null;
  
    // 1. Detect Seller
    for (const seller of KNOWN_SELLERS) {
      if (new RegExp(`\\b${seller}\\b`, 'i').test(text)) {
        detectedSeller = seller;
        break;
      }
    }
  
    // 2. Detect Invoice Number (e.g., Invoice No: SLA302377967178)
    const invMatch = text.match(/(?:Invoice\s*No|Invoice\s*Number)[\s\:\-]+([A-Z0-9]+)/i);
    if (invMatch) {
      invoiceNumber = invMatch[1].trim();
    }
  
    // 3. Detect Main Product Line
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      for (const brand of KNOWN_BRANDS) {
        if (line.toUpperCase().includes(brand)) {
          // Strip common invoice tags like "ZPLU - "
          detectedProduct = line.replace(/^[A-Z0-9\s\-]+-\s*/i, '').trim();
          break;
        }
      }
      if (detectedProduct) break;
    }
  
    return {
      seller: detectedSeller,
      product_name: detectedProduct,
      invoice_number: invoiceNumber
    };
  }