export const DYNASTY_SYMBOLS = [
  'account_balance',
  'mosque',
  'church',
  'military_tech',
  'temple_buddhist',
  'castle',
  'diamond',
  'sailing',
  'shield',
  'sunny',
  'landscape',
  'architecture',
  'school',
  'waves',
  'sports_martial_arts',
  'diversity_3',
  'forest',
  'globe_asia',
  'spa',
  'stars',
] as const;

const DYNASTY_SYMBOL_SET = new Set<string>(DYNASTY_SYMBOLS);

export function sanitizeDynastySymbol(symbol?: string | null): string {
  if (!symbol) {
    return DYNASTY_SYMBOLS[0];
  }

  return DYNASTY_SYMBOL_SET.has(symbol) ? symbol : DYNASTY_SYMBOLS[0];
}
