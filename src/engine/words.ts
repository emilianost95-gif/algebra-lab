/** Números en palabras (español), para el traductor de lenguaje algebraico. */

const UNITS = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve',
  'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciseis', 'diecisiete',
  'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidos', 'veintitres',
  'veinticuatro', 'veinticinco', 'veintiseis', 'veintisiete', 'veintiocho', 'veintinueve',
];
const TENS: Record<number, string> = {
  30: 'treinta', 40: 'cuarenta', 50: 'cincuenta', 60: 'sesenta',
  70: 'setenta', 80: 'ochenta', 90: 'noventa',
};
const HUNDREDS: Record<number, string> = {
  100: 'cien', 200: 'doscientos', 300: 'trescientos', 400: 'cuatrocientos', 500: 'quinientos',
  600: 'seiscientos', 700: 'setecientos', 800: 'ochocientos', 900: 'novecientos',
};

export function numberToWords(n: number): string {
  if (!Number.isInteger(n)) return String(n);
  if (n < 0) return `menos ${numberToWords(-n)}`;
  if (n < 30) return UNITS[n]!;
  if (n < 100) {
    const t = Math.floor(n / 10) * 10;
    const u = n % 10;
    return u === 0 ? TENS[t]! : `${TENS[t]} y ${UNITS[u]}`;
  }
  if (n === 100) return 'cien';
  if (n < 1000) {
    const h = Math.floor(n / 100) * 100;
    const r = n % 100;
    const head = h === 100 ? 'ciento' : HUNDREDS[h]!;
    return r === 0 ? head : `${head} ${numberToWords(r)}`;
  }
  if (n === 1000) return 'mil';
  if (n < 1_000_000) {
    const m = Math.floor(n / 1000);
    const r = n % 1000;
    const head = m === 1 ? 'mil' : `${numberToWords(m)} mil`;
    return r === 0 ? head : `${head} ${numberToWords(r)}`;
  }
  return String(n);
}

/** Diccionario inverso: "dieciocho" -> 18 */
export const WORD_TO_NUMBER: Record<string, number> = (() => {
  const map: Record<string, number> = {};
  UNITS.forEach((w, i) => (map[w] = i));
  Object.entries(TENS).forEach(([k, w]) => (map[w] = Number(k)));
  Object.entries(HUNDREDS).forEach(([k, w]) => (map[w] = Number(k)));
  map['cien'] = 100;
  map['ciento'] = 100;
  map['mil'] = 1000;
  map['un'] = 1;
  map['una'] = 1;
  // compuestos frecuentes: treinta y cinco, cuarenta y dos, ...
  for (const [tenVal, tenWord] of Object.entries(TENS)) {
    for (let u = 1; u <= 9; u++) {
      map[`${tenWord} y ${UNITS[u]}`] = Number(tenVal) + u;
    }
  }
  return map;
})();

/** Saca tildes y pasa a minúsculas, para comparar sin problemas. */
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ordinales / multiplicadores usados en los enunciados. */
export const MULTIPLIERS: Record<string, number> = {
  doble: 2, duplo: 2, triple: 3, triplo: 3, cuadruple: 4, cuadruplo: 4,
  quintuple: 5, quintuplo: 5, sextuple: 6, septuple: 7, octuple: 8, decuplo: 10,
};

export const DIVISORS: Record<string, number> = {
  mitad: 2, medio: 2, media: 2,
  tercio: 3, tercera: 3, tercer: 3,
  cuarto: 4, cuarta: 4,
  quinto: 5, quinta: 5,
  sexto: 6, sexta: 6,
  decimo: 10, decima: 10,
};
