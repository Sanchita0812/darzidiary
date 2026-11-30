const MONTHS = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const WEEKDAYS = {
  sunday: 0,
  sun: 0,
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thur: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
};

const GARMENT_KEYWORDS = [
  { id: 'salwar', words: ['salwar', 'kameez', 'churidar', 'anarkali', 'suit'] },
  { id: 'sherwani', words: ['sherwani', 'bandhgala', 'achkan'] },
  { id: 'lehenga', words: ['lehenga', 'lahenga', 'ghagra'] },
  { id: 'saree', words: ['saree', 'sari', 'pico', 'fall'] },
  { id: 'blouse', words: ['blouse', 'choli'] },
  { id: 'kurta', words: ['kurta', 'kurtas', 'kurti', 'panjabi'] },
  { id: 'shirt', words: ['shirt', 'shirts'] },
  { id: 'trousers', words: ['trouser', 'trousers', 'pant', 'pants', 'pyjama', 'pajama', 'palazzo'] },
  { id: 'alteration', words: ['alteration', 'alter', 'hem', 'shorten', 'tighten', 'loosen'] },
];

const DEVANAGARI_DIGITS = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const HINDI_TO_ENGLISH_TERMS = [
  // Customer & contact
  ['नाम', 'name'],
  ['ग्राहक', 'customer'],
  ['फ़ोन', 'phone'],
  ['फोन', 'phone'],
  ['मोबाइल', 'mobile'],
  ['नंबर', 'number'],
  // Measurements / metrics
  ['छाती', 'chest'],
  ['सीना', 'chest'],
  ['कमर', 'waist'],
  ['हिप', 'hip'],
  ['सीट', 'hip'],
  ['कंधा', 'shoulder'],
  ['तीरा', 'shoulder'],
  ['आस्तीन', 'sleeve'],
  ['बाजू', 'sleeve'],
  ['बांह', 'sleeve'],
  ['लंबाई', 'length'],
  ['लम्बाई', 'length'],
  ['गला', 'neck'],
  ['कॉलर', 'collar'],
  ['इनसीम', 'inseam'],
  ['मोरी', 'inseam'],
  ['पोंचा', 'inseam'],
  // Units
  ['सेंटीमीटर', 'cm'],
  ['सेमी', 'cm'],
  ['इंच', 'inches'],
  // Garments
  ['सलवार', 'salwar'],
  ['कमीज़', 'kameez'],
  ['कमीज', 'kameez'],
  ['ब्लाउज़', 'blouse'],
  ['ब्लाउज', 'blouse'],
  ['कुर्ता', 'kurta'],
  ['कुर्ते', 'kurtas'],
  ['कुर्ती', 'kurti'],
  ['शर्ट', 'shirt'],
  ['पैंट', 'pant'],
  ['ट्राउजर', 'trouser'],
  ['शेरवानी', 'sherwani'],
  ['लहंगा', 'lehenga'],
  ['साड़ी', 'saree'],
  ['पिको', 'pico'],
  ['फॉल', 'fall'],
  ['ऑल्टरेशन', 'alteration'],
  // Dates & weekdays
  ['परसों', 'parso'],
  ['कल', 'tomorrow'],
  ['आज', 'today'],
  ['सोमवार', 'monday'],
  ['मंगलवार', 'tuesday'],
  ['बुधवार', 'wednesday'],
  ['गुरुवार', 'thursday'],
  ['वीरवार', 'thursday'],
  ['शुक्रवार', 'friday'],
  ['शनिवार', 'saturday'],
  ['रविवार', 'sunday'],
  // Amounts & quantity
  ['एडवांस', 'advance'],
  ['अग्रिम', 'advance'],
  ['कुल', 'total'],
  ['रुपये', 'rupees'],
  ['रुपए', 'rupees'],
  ['पीस', 'pieces'],
  ['नग', 'pieces'],
  ['एक', 'one'],
  ['दो', 'two'],
  ['तीन', 'three'],
  ['चार', 'four'],
  ['पांच', 'five'],
  ['पाँच', 'five'],
  ['छह', 'six'],
  ['सात', 'seven'],
  ['आठ', 'eight'],
  ['नौ', 'nine'],
  ['दस', 'ten'],
];

/**
 * Normalizes Devanagari digits and Hindi tailoring/date/metric terms to English
 * on a temporary copy for parsing (never modifies the user's input text).
 */
export function normalizeForParsing(text) {
  if (!text) return '';
  let out = text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
  for (const [hi, en] of HINDI_TO_ENGLISH_TERMS) {
    out = out.split(hi).join(` ${en} `);
  }
  return out.replace(/\s+/g, ' ').trim();
}

function toLocalISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(base, days) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

export function extractDateFromText(text, referenceDate = new Date()) {
  if (!text) return '';
  const lower = normalizeForParsing(text).toLowerCase();

  // 1. ISO date: YYYY-MM-DD
  const isoMatch = /\b(20\d{2})-(0?[1-9]|1[0-2])-(0?[1-9]|[12]\d|3[01])\b/.exec(lower);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    return toLocalISODate(new Date(y, m, d));
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY or DD/MM
  const slashMatch = /\b(0?[1-9]|[12]\d|3[01])[/-](0?[1-9]|1[0-2])(?:[/-](\d{2,4}))?\b/.exec(lower);
  if (slashMatch) {
    const d = Number(slashMatch[1]);
    const m = Number(slashMatch[2]) - 1;
    let y = slashMatch[3] ? Number(slashMatch[3]) : referenceDate.getFullYear();
    if (y < 100) y += 2000;
    return toLocalISODate(new Date(y, m, d));
  }

  // 3. "5 December", "5th Dec", "5 Dec 2026"
  const monthNamesPattern = Object.keys(MONTHS).join('|');
  const dayFirstRegex = new RegExp(
    `\\b(0?[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?\\s+(${monthNamesPattern})(?:\\s+(20\\d{2}))?\\b`,
    'i'
  );
  const dayFirstMatch = dayFirstRegex.exec(lower);
  if (dayFirstMatch) {
    const d = Number(dayFirstMatch[1]);
    const m = MONTHS[dayFirstMatch[2].toLowerCase()];
    const y = dayFirstMatch[3] ? Number(dayFirstMatch[3]) : referenceDate.getFullYear();
    return toLocalISODate(new Date(y, m, d));
  }

  // 4. "December 5", "Dec 5th", "Nov 30, 2026"
  const monthFirstRegex = new RegExp(
    `\\b(${monthNamesPattern})\\s+(0?[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?\\b`,
    'i'
  );
  const monthFirstMatch = monthFirstRegex.exec(lower);
  if (monthFirstMatch) {
    const m = MONTHS[monthFirstMatch[1].toLowerCase()];
    const d = Number(monthFirstMatch[2]);
    const y = monthFirstMatch[3] ? Number(monthFirstMatch[3]) : referenceDate.getFullYear();
    return toLocalISODate(new Date(y, m, d));
  }

  // 5. Relative words
  if (/\bday after tomorrow\b|\bparso\b/.test(lower)) {
    return toLocalISODate(addDays(referenceDate, 2));
  }
  if (/\btomorrow\b|\btmrw\b|\bkal\b/.test(lower)) {
    return toLocalISODate(addDays(referenceDate, 1));
  }
  if (/\btoday\b|\baaj\b/.test(lower)) {
    return toLocalISODate(addDays(referenceDate, 0));
  }

  // 6. Weekday names (next occurrence 1..7 days ahead)
  const weekdayPattern = Object.keys(WEEKDAYS).join('|');
  const weekdayRegex = new RegExp(`\\b(${weekdayPattern})\\b`, 'i');
  const weekdayMatch = weekdayRegex.exec(lower);
  if (weekdayMatch) {
    const targetDay = WEEKDAYS[weekdayMatch[1].toLowerCase()];
    const currentDay = referenceDate.getDay();
    let diff = (targetDay - currentDay + 7) % 7;
    if (diff === 0) diff = 7;
    return toLocalISODate(addDays(referenceDate, diff));
  }

  return '';
}

export function extractCustomerFromText(text, customers = []) {
  if (!text || !customers.length) return '';
  const lower = text.toLowerCase();

  for (const cust of customers) {
    const name = (cust.name || '').trim().toLowerCase();
    if (name && lower.includes(name)) {
      return cust.id;
    }
  }

  for (const cust of customers) {
    const tokens = (cust.name || '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((tok) => tok.length >= 3);
    for (const tok of tokens) {
      const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
        return cust.id;
      }
    }
  }

  return '';
}

export function extractGarmentFromText(text) {
  if (!text) return '';
  const lower = normalizeForParsing(text).toLowerCase();

  for (const group of GARMENT_KEYWORDS) {
    for (const word of group.words) {
      if (new RegExp(`\\b${word}\\b`, 'i').test(lower)) {
        return group.id;
      }
    }
  }

  return '';
}

export function extractAmountsFromText(text) {
  if (!text) return { price: '', advance: '' };
  const lower = normalizeForParsing(text).toLowerCase();

  let advance = '';
  const advMatch =
    /\b(?:advance|adv|paid)\s*(?:rs\.?|₹|inr)?\s*(\d{2,6})\b|\b(\d{2,6})\s*(?:rs\.?|₹|rupees)?\s*(?:advance|adv)\b/i.exec(
      lower
    );
  if (advMatch) {
    advance = advMatch[1] || advMatch[2] || '';
  }

  let price = '';
  const priceMatch =
    /\b(?:price|total|amount|bill|rate)\s*(?:rs\.?|₹|inr)?\s*(\d{2,6})\b|(?:rs\.?|₹)\s*(\d{2,6})\b|\b(\d{2,6})\s*(?:rupees|rs\.?|inr)\b/i.exec(
      lower
    );
  if (priceMatch) {
    const candidate = priceMatch[1] || priceMatch[2] || priceMatch[3] || '';
    if (candidate && candidate !== advance) {
      price = candidate;
    }
  }

  return { price, advance };
}

const NUMBER_WORDS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

const ALL_GARMENT_WORDS = [
  ...GARMENT_KEYWORDS.flatMap((g) => g.words),
  'piece',
  'pieces',
  'pcs',
  'pc',
  'item',
  'items',
  'garment',
  'garments',
  'set',
  'sets',
  'pair',
  'pairs',
];

const METRIC_ALIASES = {
  chest: ['chest', 'bust', 'seena', 'chhati'],
  waist: ['waist', 'kamar'],
  hip: ['hip', 'hips', 'seat'],
  shoulder: ['shoulder', 'shoulders', 'teera', 'kandha'],
  sleeve: ['sleeve', 'sleeves', 'aasteen', 'baju'],
  length: ['length', 'lambai'],
  neck: ['neck', 'collar', 'gala'],
  inseam: ['inseam', 'bottom'],
};

export function extractQuantityFromText(text) {
  if (!text) return '';
  const lower = normalizeForParsing(text).toLowerCase();

  const explicit = /\b(?:qty|quantity|count)\s*[:=\-]?\s*(\d{1,3})\b/i.exec(lower);
  if (explicit) {
    return explicit[1];
  }

  const garmentUnion = ALL_GARMENT_WORDS.join('|');
  const numWordUnion = Object.keys(NUMBER_WORDS).join('|');
  const beforeGarmentRegex = new RegExp(
    `\\b(\\d{1,3}|${numWordUnion})\\s+(?:[a-z]+\\s+){0,2}(?:${garmentUnion})\\b`,
    'i'
  );
  const match = beforeGarmentRegex.exec(lower);
  if (match) {
    const raw = match[1].toLowerCase();
    if (NUMBER_WORDS[raw]) return String(NUMBER_WORDS[raw]);
    return raw;
  }

  return '';
}

export function extractMetricsFromText(text) {
  const metrics = {
    unit: 'in',
    chest: '',
    waist: '',
    hip: '',
    shoulder: '',
    sleeve: '',
    length: '',
    neck: '',
    inseam: '',
  };
  if (!text) return metrics;
  const lower = normalizeForParsing(text).toLowerCase();

  if (/\b\d+(?:\.\d+)?\s*(?:cm|cms|centimeter|centimeters)\b/i.test(lower)) {
    metrics.unit = 'cm';
  }

  for (const [field, aliases] of Object.entries(METRIC_ALIASES)) {
    const aliasUnion = aliases.join('|');
    const afterRegex = new RegExp(
      `\\b(?:${aliasUnion})\\s*(?:is|ki|ka|ke|=|:|-)?\\s*(\\d{1,3}(?:\\.\\d{1,2})?)\\b`,
      'i'
    );
    const afterMatch = afterRegex.exec(lower);
    if (afterMatch) {
      metrics[field] = afterMatch[1];
      continue;
    }

    const beforeRegex = new RegExp(
      `\\b(\\d{1,3}(?:\\.\\d{1,2})?)\\s*(?:in|inch|inches|cm|cms)?\\s*(?:${aliasUnion})\\b`,
      'i'
    );
    const beforeMatch = beforeRegex.exec(lower);
    if (beforeMatch) {
      metrics[field] = beforeMatch[1];
    }
  }

  return metrics;
}

/**
 * Extracts structured order fields from free-form dictated or typed text
 * (supports English and Hindi/Devanagari input, defaulting metrics to inches).
 */
export function parseOrderText(text, customers = [], referenceDate = new Date()) {
  const { price, advance } = extractAmountsFromText(text);
  return {
    customerId: extractCustomerFromText(text, customers),
    garmentType: extractGarmentFromText(text),
    quantity: extractQuantityFromText(text),
    dueDate: extractDateFromText(text, referenceDate),
    price,
    advance,
    metrics: extractMetricsFromText(text),
  };
}

/**
 * Extracts customer name, 10-digit phone number, and measurement metrics
 * from free-form dictated or typed text (supports English and Hindi/Devanagari).
 */
export function parseCustomerText(text) {
  if (!text) {
    return { name: '', phone: '', metrics: extractMetricsFromText('') };
  }

  const normalized = normalizeForParsing(text);

  // Extract 10-digit phone number (with optional +91/0 and spaces/dashes)
  let phone = '';
  const phoneMatch = /(?:\+?91[\s-]?)?0?([6-9]\d{4}[\s-]?\d{5})\b/.exec(normalized);
  if (phoneMatch) {
    phone = phoneMatch[1].replace(/[\s-]/g, '');
  }

  // Extract name from explicit "name is ..." or leading segment before comma/dash/phone
  let name = '';
  const explicitName = /\b(?:name(?:\s+is)?|customer(?:\s+name)?)\s*[:\-]?\s*([a-zA-Z\u0900-\u0D7F.\s]{2,40}?)(?=[,\-\n]|(?:\b(?:phone|mobile|number|ph)\b)|(?:\d)|$)/i.exec(
    normalized
  );
  if (explicitName) {
    name = explicitName[1].trim();
  } else {
    const leadingSegment = normalized.split(/[,—\-\n]/)[0] || '';
    const cleaned = leadingSegment
      .replace(/\b(?:phone|mobile|number|ph|chest|waist|hip|shoulder|sleeve|length|neck|inseam)\b.*$/i, '')
      .replace(/\d+.*$/, '')
      .trim();
    const wordCount = cleaned ? cleaned.split(/\s+/).length : 0;
    if (cleaned.length >= 2 && wordCount >= 1 && wordCount <= 4) {
      name = cleaned;
    }
  }

  return {
    name,
    phone,
    metrics: extractMetricsFromText(text),
  };
}
