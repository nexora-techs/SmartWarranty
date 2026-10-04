// Matches "Date & Time: 10/02/2026" or standalone DD/MM/YYYY dates
const DATE_EXPLICIT_PATTERN = /(?:date|invoice\s*date|date\s*&\s*time)[\s\:\-]+([0-3]?[0-9][/\-\.][0-1]?[0-9][/\-\.](?:20|19)?\d{2})/gi;

const GENERAL_DATE_PATTERNS = [
  /\b([0-3]?[0-9][/\-\.][0-1]?[0-9][/\-\.](?:20|19)?\d{2})\b/g,
  /\b((?:20|19)\d{2}[/\-\.][0-1]?[0-9][/\-\.][0-3]?[0-9])\b/g
];

function parseIndianDate(rawStr) {
  const parts = rawStr.split(/[/.\-]/);
  if (parts.length === 3) {
    let day, month, year;
    if (parts[0].length === 4) {
      // YYYY-MM-DD
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      day = parseInt(parts[2], 10);
    } else {
      // DD/MM/YYYY (Standard Indian invoice format)
      day = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      year = parseInt(parts[2].length === 2 ? `20${parts[2]}` : parts[2], 10);
    }

    const dt = new Date(Date.UTC(year, month, day));
    if (!isNaN(dt.getTime()) && year >= 2020 && year <= 2030) {
      return dt.toISOString().split('T')[0];
    }
  }
  return null;
}

export function extractDates(text) {
  const detected = [];
  const seen = new Set();

  // 1. Look for explicit "Date: DD/MM/YYYY" first
  let explicitMatch;
  while ((explicitMatch = DATE_EXPLICIT_PATTERN.exec(text)) !== null) {
    const raw = explicitMatch[1].trim();
    const normalized = parseIndianDate(raw);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      detected.push({ raw_text: raw, normalized_date: normalized, priority: 'high' });
    }
  }

  // 2. Fallback to general date regexes
  for (const regex of GENERAL_DATE_PATTERNS) {
    let match;
    while ((match = regex.exec(text)) !== null) {
      const raw = match[1].trim();
      const normalized = parseIndianDate(raw);
      if (normalized && !seen.has(normalized)) {
        seen.add(normalized);
        detected.push({ raw_text: raw, normalized_date: normalized, priority: 'medium' });
      }
    }
  }

  return detected;
}