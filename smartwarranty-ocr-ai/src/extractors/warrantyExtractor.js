const WARRANTY_PATTERNS = [
  /\b(\d{1,2})\s*(year|years|yr|yrs|month|months|mo|mos)\s*(?:manufacturer\s*|brand\s*|standard\s*|comprehensive\s*|limited\s*)?(?:warranty|guarantee)\b/gi,
  /(?:warranty|guarantee)\s*(?:period|duration|term)?[\s:\-]+(\d{1,2})\s*(year|years|yr|yrs|month|months|mo|mos)\b/gi,
];

export function extractWarranty(text) {
  const results = [];
  const seen = new Set();

  for (const pattern of WARRANTY_PATTERNS) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const value = parseInt(match[1], 10);
      const unit = match[2].toLowerCase();

      let months = 0;
      if (unit.startsWith('y')) {
        months = value * 12;
      } else if (unit.startsWith('m')) {
        months = value;
      }

      if (months > 0 && months <= 120 && !seen.has(months)) {
        seen.add(months);
        results.push({
          raw_text: match[0].trim(),
          period_months: months,
        });
      }
    }
  }

  return {
    warrantyPeriodMonths: results.length > 0 ? results[0].period_months : null,
    candidates: results,
  };
}