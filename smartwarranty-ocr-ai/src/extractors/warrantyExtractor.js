const WARRANTY_PATTERN = /\b(\d{1,2})\s*(year|years|yr|yrs|month|months|mo|mos)\s*(?:warranty|guarantee)?\b/gi;

export function extractWarranty(text) {
  const results = [];
  let match;

  while ((match = WARRANTY_PATTERN.exec(text)) !== null) {
    const value = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();

    let months = 0;
    if (unit.startsWith('y')) {
      months = value * 12;
    } else if (unit.startsWith('m')) {
      months = value;
    }

    if (months > 0 && months <= 120) {
      results.push({
        raw_text: match[0].trim(),
        period_months: months
      });
    }
  }
  return results;
}