const HIGH_PRIORITY_TOTAL_PATTERNS = [
  /(?:grand\s*total|net\s*amount\s*payable|amount\s*payable|final\s*amount|total\s*payable|invoice\s*total)[\s:\-]*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)/gi,
  /\bTOTAL\s*:\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)/gi,
  /(?:total\s*amt|total\s*amount)[\s:\-]*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d{1,2})?)/gi,
];

const CURRENCY_PATTERNS = [
  /(?:INR|Rs\.?|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi,
];

const EXCLUDE_LINE_KEYWORDS = /\b(?:subtotal|sub\s*total|cgst|sgst|igst|tax\s*amount|discount|savings|round\s*off)\b/i;

export function extractAmounts(text) {
  const highPriority = [];
  const fallback = [];
  const seen = new Set();

  const lines = text.split('\n');

  for (const line of lines) {
    if (EXCLUDE_LINE_KEYWORDS.test(line)) continue;

    for (const pattern of HIGH_PRIORITY_TOTAL_PATTERNS) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(line)) !== null) {
        const rawVal = match[1].trim();
        const numericClean = parseFloat(rawVal.replace(/,/g, ''));
        if (!isNaN(numericClean) && numericClean > 0 && !seen.has(`hp:${numericClean}`)) {
          seen.add(`hp:${numericClean}`);
          highPriority.push({ raw_text: rawVal, value: numericClean, priority: 'high' });
        }
      }
    }

    for (const pattern of CURRENCY_PATTERNS) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(line)) !== null) {
        const rawVal = match[1].trim();
        const numericClean = parseFloat(rawVal.replace(/,/g, ''));
        if (!isNaN(numericClean) && numericClean > 0 && !seen.has(`fb:${numericClean}`)) {
          seen.add(`fb:${numericClean}`);
          fallback.push({ raw_text: rawVal, value: numericClean, priority: 'medium' });
        }
      }
    }
  }

  highPriority.sort((a, b) => b.value - a.value);
  fallback.sort((a, b) => b.value - a.value);

  const combined = highPriority.length > 0 ? [...highPriority, ...fallback] : fallback;
  return {
    totalAmount: combined.length > 0 ? combined[0].value : null,
    candidates: combined,
  };
}