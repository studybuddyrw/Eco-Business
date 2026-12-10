/**
 * Kora Voice — deterministic product parser.
 *
 * Turns a spoken transcript such as
 *   "Add 20 bottles of water at 500 francs each."
 * into structured product fields:
 *   name Water, quantity 20, unit Bottles, selling price 500 RWF
 *
 * Rules:
 *  - Nothing is invented. A field the transcript does not state stays empty.
 *  - Matching is deterministic: fixed patterns, fixed word lists, no AI call.
 *  - English and French words are recognised; Kinyarwanda recognition still
 *    works for the text itself, but fields it cannot map stay empty and the
 *    user is asked to correct them by hand.
 */

export type VoiceField =
  | 'name'
  | 'quantity'
  | 'unit'
  | 'sellingPrice'
  | 'barcode'
  | 'supplier'
  | 'costPrice'
  | 'category'
  | 'brand'
  | 'description';

export interface ParsedProductVoice {
  name: string;
  quantity: string;
  unit: string;
  sellingPrice: string;
  costPrice: string;
  barcode: string;
  supplier: string;
  category: string;
  brand: string;
  description: string;
  currency: 'RWF' | 'USD' | 'EUR' | '';
  /** Required fields the transcript did not provide. */
  missingRequired: VoiceField[];
  /** Short, human readable notes about what was and was not understood. */
  notes: string[];
}

export const EMPTY_PARSED_PRODUCT: ParsedProductVoice = {
  name: '',
  quantity: '',
  unit: '',
  sellingPrice: '',
  costPrice: '',
  barcode: '',
  supplier: '',
  category: '',
  brand: '',
  description: '',
  currency: '',
  missingRequired: ['name', 'quantity', 'unit', 'sellingPrice'],
  notes: [],
};

/** Unit word → the label stored on the product (English display form). */
const UNITS: Record<string, string> = {
  // English
  bottle: 'Bottles',
  bottles: 'Bottles',
  bag: 'Bags',
  bags: 'Bags',
  box: 'Boxes',
  boxes: 'Boxes',
  carton: 'Cartons',
  cartons: 'Cartons',
  pack: 'Packs',
  packs: 'Packs',
  packet: 'Packets',
  packets: 'Packets',
  piece: 'Pieces',
  pieces: 'Pieces',
  pcs: 'Pieces',
  pc: 'Pieces',
  kg: 'Kg',
  kilo: 'Kg',
  kilos: 'Kg',
  kilogram: 'Kg',
  kilograms: 'Kg',
  gram: 'Grams',
  grams: 'Grams',
  g: 'Grams',
  litre: 'Litres',
  litres: 'Litres',
  liter: 'Litres',
  liters: 'Litres',
  l: 'Litres',
  dozen: 'Dozen',
  dozens: 'Dozen',
  ton: 'Tons',
  tons: 'Tons',
  tonne: 'Tons',
  tonnes: 'Tons',
  plate: 'Plates',
  plates: 'Plates',
  bunch: 'Bunches',
  bunches: 'Bunches',
  pair: 'Pairs',
  pairs: 'Pairs',
  roll: 'Rolls',
  rolls: 'Rolls',
  sack: 'Sacks',
  sacks: 'Sacks',
  tray: 'Trays',
  trays: 'Trays',
  can: 'Cans',
  cans: 'Cans',
  jar: 'Jars',
  jars: 'Jars',
  tub: 'Tubs',
  tubs: 'Tubs',
  cup: 'Cups',
  cups: 'Cups',
  bundle: 'Bundles',
  bundles: 'Bundles',
  slice: 'Slices',
  slices: 'Slices',
  drum: 'Drums',
  drums: 'Drums',
  sachet: 'Sachets',
  sachets: 'Sachets',
  tablet: 'Tablets',
  tablets: 'Tablets',
  // French
  bouteille: 'Bottles',
  bouteilles: 'Bottles',
  sac: 'Bags',
  sacs: 'Bags',
  boite: 'Boxes',
  boîte: 'Boxes',
  boites: 'Boxes',
  boîtes: 'Boxes',
  paquet: 'Packs',
  paquets: 'Packs',
  gramme: 'Grams',
  grammes: 'Grams',
  douzaine: 'Dozen',
  douzaines: 'Dozen',
  assiette: 'Plates',
  assiettes: 'Plates',
  botte: 'Bunches',
  bottes: 'Bunches',
  paire: 'Pairs',
  paires: 'Pairs',
  rouleau: 'Rolls',
  rouleaux: 'Rolls',
};

const UNIT_PATTERN = Object.keys(UNITS)
  .sort((a, b) => b.length - a.length)
  .join('|');

const CURRENCY_WORDS: Record<string, ParsedProductVoice['currency']> = {
  franc: 'RWF',
  francs: 'RWF',
  rwf: 'RWF',
  fr: 'RWF',
  usd: 'USD',
  dollar: 'USD',
  dollars: 'USD',
  $: 'USD',
  euro: 'EUR',
  euros: 'EUR',
  '€': 'EUR',
};

/** Words that always mean the product name has ended. */
const NAME_STOP_WORDS = [
  'at',
  'for',
  'each',
  'per',
  'cost',
  'price',
  'supplier',
  'brand',
  'category',
  'barcode',
  'sku',
  'code',
  'description',
  'and',
  'with',
  'the price',
  'in',
  'from',
  'to',
  // French
  'à',
  'a',
  'pour',
  'chaque',
  'fournisseur',
  'marque',
  'categorie',
  'catégorie',
  'prix',
  'cout',
  'coût',
];

const CURRENCY = '(francs?|rwf|fr\\b|usd|dollars?|\\$|€|euros?|euro)';

/**
 * Reads "12,000", "12.000", "1 500" and "5.5" as numbers.
 * A separator is treated as thousands when it groups exactly three digits.
 */
export function parseAmount(raw: string): number | null {
  if (!raw) return null;
  const trimmed = raw.replace(/\s+/g, '');
  if (!/^\d[\d.,]*$/.test(trimmed)) return null;

  if (/^\d{1,3}([.,]\d{3})+$/.test(trimmed)) {
    const value = Number(trimmed.replace(/[.,]/g, ''));
    return Number.isFinite(value) ? value : null;
  }

  const normalised = trimmed.replace(',', '.');
  const value = Number(normalised);
  return Number.isFinite(value) ? value : null;
}

function titleCase(value: string) {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\b[\p{L}\p{N}]/gu, (char) => char.toUpperCase());
}

/**
 * Normalises a value the transcript produced: all-lowercase runs (speech
 * recognisers usually return sentence case only) are title-cased, anything
 * the speaker actually capitalised — a brand name, for example — is kept.
 */
function displayName(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed === trimmed.toLowerCase() ? titleCase(trimmed) : trimmed;
}

function currencyFrom(word: string | undefined): ParsedProductVoice['currency'] {
  if (!word) return '';
  return CURRENCY_WORDS[word.toLowerCase()] ?? '';
}

function stopNameAt(value: string) {
  let result = value.replace(/[,;:.!?]+$/, '').trim();
  for (const stop of NAME_STOP_WORDS) {
    const index = result.toLowerCase().indexOf(` ${stop} `);
    if (index > 0) result = result.slice(0, index);
    const end = result.toLowerCase().endsWith(` ${stop}`);
    if (end) result = result.slice(0, -(stop.length + 1));
  }
  return result.replace(/[,;:.!?]+$/, '').trim();
}

export function parseProductVoice(rawTranscript: string): ParsedProductVoice {
  const transcript = rawTranscript.trim();
  const parsed: ParsedProductVoice = { ...EMPTY_PARSED_PRODUCT, missingRequired: [], notes: [] };
  if (!transcript) {
    parsed.missingRequired = ['name', 'quantity', 'unit', 'sellingPrice'];
    return parsed;
  }

  // Keep the original casing so brand and supplier names survive intact.
  let working = transcript;

  // ---------------------------------------------------------------- cost price
  // "bought 5 kg of rice at 300 francs" — the number right after a cost verb.
  const costPatternA = new RegExp(
    `\\b(?:bought|purchase[d]?|paid|buy(?:ing)?)\\b(?:(?!sell|charg|price|cost)[\\s\\S]){0,40}?\\b(?:at|for|à|a)\\s+(\\d[\\d\\s.,]*)\\s*${CURRENCY}?`,
    'i'
  );
  // "cost 300 francs" / "cost price 300" / "prix d'achat 300"
  const costPatternB = new RegExp(
    `\\b(?:cost(?:\\s+price)?|purchase\\s+price|prix\\s+d(?:'|’)achat)\\s*(?:is|of|:|=|est)?\\s*(\\d[\\d\\s.,]*)\\s*${CURRENCY}?`,
    'i'
  );
  const costMatch = working.match(costPatternA) ?? working.match(costPatternB);
  if (costMatch && costMatch[1]) {
    const value = parseAmount(costMatch[1]);
    if (value !== null && value > 0) {
      parsed.costPrice = String(value);
      parsed.currency = currencyFrom(costMatch[2]) || parsed.currency;
      // Drop only the price itself: the match can span the quantity
      // ("bought 5 kg of rice at 300 francs") and that quantity must survive.
      const cutFrom = costMatch[0].toLowerCase().lastIndexOf(costMatch[1].toLowerCase());
      const kept =
        cutFrom >= 0 ? costMatch[0].slice(0, cutFrom).replace(/\b(?:at|for|à|a)\s*$/i, ' ') : ' ';
      working = working.replace(costMatch[0], kept);
      parsed.notes.push(`Cost price read as ${value}.`);
    }
  }

  // ------------------------------------------------------------ selling price
  const pricePatterns = [
    // "at 500 francs each" / "for 12,000 francs" / "priced at 700 rwf"
    new RegExp(
      `\\b(?:at|for|priced\\s+(?:at|of)|price(?:d)?|costing|charg(?:e|ing)|selling\\s+(?:at|for)|sell\\s+(?:at|for))\\s+(\\d[\\d\\s.,]*)\\s*${CURRENCY}`,
      'i'
    ),
    // "500 francs each" / "12,000 rwf"
    new RegExp(`\\b(\\d[\\d\\s.,]*)\\s*${CURRENCY}`, 'i'),
    // "500 each" / "per bottle 500"
    /\b(?:each|per)\s+(\d[\d\s.,]{2,})\b/i,
  ];

  for (const pattern of pricePatterns) {
    const match = working.match(pattern);
    if (!match || !match[1]) continue;
    const value = parseAmount(match[1]);
    if (value === null || value <= 0) continue;
    parsed.sellingPrice = String(value);
    parsed.currency = currencyFrom(match[2]) || parsed.currency;
    working = working.replace(match[0], ' ');
    break;
  }

  // ------------------------------------------------------------------ barcode
  const barcodeMatch = working.match(/\b(?:barcode|sku|code)\s*(?:is|:|-)?\s*([a-z0-9][a-z0-9\-_/]*)/i);
  if (barcodeMatch) {
    parsed.barcode = barcodeMatch[1];
    working = working.replace(barcodeMatch[0], ' ');
  }

  // ----------------------------------------------------------------- supplier
  const supplierMatch = working.match(
    /\b(?:supplier|fournisseur|vendor)\s*(?:is|named|called|:)?\s*([^,.;]+?)(?=\s+(?:at|for|each|per|price|cost|category|brand|barcode|and|with)\b|[,.;]|$)/i
  );
  if (supplierMatch && supplierMatch[1]) {
    parsed.supplier = displayName(supplierMatch[1]);
    working = working.replace(supplierMatch[0], ' ');
  }

  // ------------------------------------------------------------------- brand
  const brandMatch = working.match(
    /\b(?:brand|marque)\s*(?:is|named|called|:)?\s*([^,.;]+?)(?=\s+(?:at|for|each|per|price|cost|category|supplier|barcode|and|with)\b|[,.;]|$)/i
  );
  if (brandMatch && brandMatch[1]) {
    parsed.brand = displayName(brandMatch[1]);
    working = working.replace(brandMatch[0], ' ');
  }

  // ---------------------------------------------------------------- category
  const categoryMatch = working.match(
    /\b(?:category|categorie|catégorie)\s*(?:is|:)?\s*([^,.;]+?)(?=\s+(?:at|for|each|per|price|cost|supplier|brand|barcode|and|with)\b|[,.;]|$)/i
  );
  if (categoryMatch && categoryMatch[1]) {
    parsed.category = displayName(categoryMatch[1]);
    working = working.replace(categoryMatch[0], ' ');
  }

  // -------------------------------------------------------------- description
  const descriptionMatch = working.match(/\b(?:description|describe)\s*(?:is|:)?\s*(.+)$/i);
  if (descriptionMatch && descriptionMatch[1]) {
    parsed.description = descriptionMatch[1].trim();
    working = working.replace(descriptionMatch[0], ' ');
  }

  // -------------------------------------------------- quantity, unit, name ----
  const unitRegex = new RegExp(`\\b(\\d+(?:[.,]\\d+)?)\\s*(${UNIT_PATTERN})\\b`, 'i');
  const unitMatch = working.match(unitRegex);

  if (unitMatch) {
    const quantity = parseAmount(unitMatch[1]);
    if (quantity !== null) parsed.quantity = String(quantity);
    parsed.unit = UNITS[unitMatch[2].toLowerCase()] ?? titleCase(unitMatch[2]);

    // The product name is what follows "of" / "named" / "called" / French "de".
    const after = working.slice(unitMatch.index! + unitMatch[0].length);
    const nameMatch = after.match(/^\s*(?:of|named|called|de|du|des|d(?:’|')|:)\s*(.+)$/i);
    if (nameMatch) {
      parsed.name = displayName(stopNameAt(nameMatch[1]));
    } else {
      // e.g. "20 water bottles" — a noun right before the quantity.
      const leading = working
        .slice(0, unitMatch.index)
        .match(/\b(?:add|new|more|only)?\s*([a-zà-ÿ'’\- ]{2,}?)\s*$/i);
      if (leading && leading[1] && !/^\d/.test(leading[1])) {
        parsed.name = displayName(stopNameAt(leading[1].replace(/^(add|new|more)\s+/i, '')));
      }
    }
  } else {
    // No unit word: still try to read "add 20 water".
    const quantityMatch = working.match(/\b(?:add|have|stock|take|ongera)\s+(\d+(?:[.,]\d+)?)\s*(?:of\s+|de\s+)?(.+)$/i);
    if (quantityMatch) {
      const quantity = parseAmount(quantityMatch[1]);
      if (quantity !== null) parsed.quantity = String(quantity);
      parsed.name = displayName(stopNameAt(quantityMatch[2]));
    } else {
      const nameOnly = working.replace(/^(add|create|new|insert|ongera|ajouter)\s+/i, '').trim();
      if (nameOnly) parsed.name = displayName(stopNameAt(nameOnly));
    }
  }

  // If the name still carries a price clause, cut it.
  parsed.name = displayName(stopNameAt(parsed.name));

  const missing: VoiceField[] = [];
  if (!parsed.name) missing.push('name');
  if (!parsed.quantity || Number(parsed.quantity) <= 0) missing.push('quantity');
  if (!parsed.unit) missing.push('unit');
  if (!parsed.sellingPrice || Number(parsed.sellingPrice) <= 0) missing.push('sellingPrice');
  parsed.missingRequired = missing;

  if (missing.length) {
    parsed.notes.push(
      missing.length === 4
        ? 'Nothing recognisable yet — try “Add 20 bottles of water at 500 francs each.”'
        : `Still needed: ${missing.join(', ')}.`
    );
  } else {
    parsed.notes.push('All required details found. Check them, then save.');
  }

  if (!parsed.currency && parsed.sellingPrice) parsed.currency = 'RWF';

  return parsed;
}

export default parseProductVoice;
