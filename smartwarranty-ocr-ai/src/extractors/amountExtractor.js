// Matches TOTAL: INR 23423.05 or Total Amt 23173.05
const AMOUNT_PATTERNS = [
  /TOTAL\s*:\s*(?:INR|Rs\.?|₹)?\s*([\d,]+\.?\d{0,2})/gi,
  /(?:grand\s*total|net\s*amount|total\s*amt|amount\s*payable)\s*[\:\-]?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+\.?\d{0,2})/gi,
  /(?:INR|₹)\s*([\d,]+\.\d{2})/gi
];

export function extractAmounts(text) {
  const amounts = [];
  const seen = new Set();

  for (const pattern of AMOUNT_PATTERNS) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const rawVal = match[1].trim();
      const numericClean = parseFloat(rawVal.replace(/,/g, ''));

      if (!isNaN(numericClean) && numericClean > 0 && !seen.has(numericClean)) {
        seen.add(numericClean);
        amounts.push({
          raw_text: rawVal,
          value: numericClean
        });
      }
    }
  }

  // Sort descending so the grand total (usually highest number) is prioritized
  amounts.sort((a, b) => b.value - a.value);
  return amounts;
}