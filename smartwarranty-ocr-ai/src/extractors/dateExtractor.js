const EXPLICIT_PURCHASE_PATTERNS = [
  /(?:invoice\s*date|purchase\s*date|bill\s*date|order\s*date|date\s*&\s*time|dated?)[\s:\-]+([0-3]?[0-9][/.\-][0-1]?[0-9][/.\-](?:20|19)?\d{2})/gi,
  /(?:invoice\s*date|purchase\s*date|bill\s*date|order\s*date|dated?)[\s:\-]+([0-3]?[0-9][\s\-](?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,\-]+(?:20|19)\d{2})/gi,
];

const EXPLICIT_EXPIRY_PATTERNS = [
  /(?:expiry\s*date|valid\s*(?:till|until|upto)|warranty\s*(?:ends|expires|valid\s*till))[\s:\-]+([0-3]?[0-9][/.\-][0-1]?[0-9][/.\-](?:20|19)?\d{2})/gi,
  /(?:expiry\s*date|valid\s*(?:till|until|upto)|warranty\s*(?:ends|expires|valid\s*till))[\s:\-]+([0-3]?[0-9][\s\-](?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,\-]+(?:20|19)\d{2})/gi,
];

const GENERAL_DATE_PATTERNS = [
  /\b([0-3]?[0-9][/.\-][0-1]?[0-9][/.\-](?:20|19)?\d{2})\b/g,
  /\b((?:20|19)\d{2}[/.\-][0-1]?[0-9][/.\-][0-3]?[0-9])\b/g,
  /\b([0-3]?[0-9][\s\-](?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,\-]+(?:20|19)\d{2})\b/gi,
];

const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

export function parseIndianDate(rawStr) {
  if (!rawStr) return null;
  const cleaned = rawStr.trim();

  const alphaMatch = cleaned.match(/^([0-3]?[0-9])[\s\-]([a-z]{3})[a-z]*[\s,\-]+((?:20|19)\d{2})$/i);
  if (alphaMatch) {
    const day = parseInt(alphaMatch[1], 10);
    const month = MONTHS[alphaMatch[2].toLowerCase()];
    const year = parseInt(alphaMatch[3], 10);
    if (month !== undefined) {
      const dt = new Date(Date.UTC(year, month, day));
      if (!isNaN(dt.getTime()) && dt.getUTCDate() === day && year >= 2015 && year <= 2035) {
        return dt.toISOString().split('T')[0];
      }
    }
    return null;
  }

  const parts = cleaned.split(/[/.\-]/);
  if (parts.length === 3) {
    let day, month, year;
    if (parts[0].length === 4) {
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      day = parseInt(parts[2], 10);
    } else {
      day = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      year = parseInt(parts[2].length === 2 ? `20${parts[2]}` : parts[2], 10);
    }

    const dt = new Date(Date.UTC(year, month, day));
    if (
      !isNaN(dt.getTime()) &&
      dt.getUTCFullYear() === year &&
      dt.getUTCMonth() === month &&
      dt.getUTCDate() === day &&
      year >= 2015 &&
      year <= 2035
    ) {
      return dt.toISOString().split('T')[0];
    }
  }
  return null;
}

export function extractDates(text) {
  const detected = [];
  const expiryDates = new Set();
  const seen = new Set();

  for (const regex of EXPLICIT_EXPIRY_PATTERNS) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      const normalized = parseIndianDate(match[1]);
      if (normalized) {
        expiryDates.add(normalized);
        if (!seen.has(`exp:${normalized}`)) {
          seen.add(`exp:${normalized}`);
          detected.push({
            raw_text: match[1].trim(),
            normalized_date: normalized,
            role: 'expiry',
            priority: 'high',
          });
        }
      }
    }
  }

  for (const regex of EXPLICIT_PURCHASE_PATTERNS) {
    regex.lastIndex = 0;
    let explicitMatch;
    while ((explicitMatch = regex.exec(text)) !== null) {
      const raw = explicitMatch[1].trim();
      const normalized = parseIndianDate(raw);
      if (normalized && !expiryDates.has(normalized) && !seen.has(`pur:${normalized}`)) {
        seen.add(`pur:${normalized}`);
        detected.push({
          raw_text: raw,
          normalized_date: normalized,
          role: 'purchase',
          priority: 'high',
        });
      }
    }
  }

  for (const regex of GENERAL_DATE_PATTERNS) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      const raw = match[1].trim();
      const normalized = parseIndianDate(raw);
      if (normalized && !expiryDates.has(normalized) && !seen.has(`pur:${normalized}`)) {
        seen.add(`pur:${normalized}`);
        detected.push({
          raw_text: raw,
          normalized_date: normalized,
          role: 'purchase',
          priority: 'medium',
        });
      }
    }
  }

  const purchaseCandidates = detected.filter((d) => d.role === 'purchase');
  const expiryCandidates = detected.filter((d) => d.role === 'expiry');

  return {
    purchaseDate: purchaseCandidates.length > 0 ? purchaseCandidates[0].normalized_date : null,
    explicitExpiryDate: expiryCandidates.length > 0 ? expiryCandidates[0].normalized_date : null,
    candidates: detected,
  };
}