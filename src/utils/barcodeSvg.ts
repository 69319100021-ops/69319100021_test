/**
 * Deterministic Code 39 SVG Barcode Generator
 * Produces crisp, scannable 1D barcode bars for product labels and screen scanning.
 */
const CODE39_MAP: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  '*': 'nwnnwnwnn',
  $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn',
  '+': 'nwnnnwnwn',
  '%': 'nnnwnwnwn',
};

export interface BarcodeBar {
  x: number;
  width: number;
}

export function buildCode39Bars(rawCode: string): { bars: BarcodeBar[]; totalWidth: number; normalized: string } {
  const normalized = rawCode
    .toUpperCase()
    .replace(/[^0-9A-Z\-\.\ \$\/\+%]/g, '-')
    .slice(0, 32);

  const encoded = `*${normalized || '0000'}*`;
  const narrow = 2;
  const wide = 5;
  const gap = 2;

  const bars: BarcodeBar[] = [];
  let cursor = 10;

  for (let i = 0; i < encoded.length; i++) {
    const pattern = CODE39_MAP[encoded[i]] ?? CODE39_MAP['-'];
    for (let j = 0; j < pattern.length; j++) {
      const width = pattern[j] === 'w' ? wide : narrow;
      if (j % 2 === 0) {
        bars.push({ x: cursor, width });
      }
      cursor += width;
    }
    cursor += gap;
  }

  return {
    bars,
    totalWidth: cursor + 8,
    normalized,
  };
}
