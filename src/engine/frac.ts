/**
 * Aritmética exacta con fracciones.
 *
 * ¿Por qué no usar números decimales de JavaScript? Porque 0.1 + 0.2 = 0.30000000000000004.
 * En una app que enseña álgebra eso es inaceptable: si el resultado de una ecuación es 1/3,
 * el estudiante tiene que ver `1/3`, no `0.3333333333333333`.
 *
 * Toda fracción se guarda siempre reducida y con denominador positivo.
 */

export interface Frac {
  /** numerador (puede ser negativo) */
  readonly n: number;
  /** denominador, siempre > 0 */
  readonly d: number;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

/** Crea una fracción reducida. `frac(4, 6)` -> 2/3 */
export function frac(n: number, d = 1): Frac {
  if (d === 0) throw new Error('División por cero');
  if (!Number.isFinite(n) || !Number.isFinite(d)) throw new Error('Número no finito');
  // Si vienen decimales (ej: 2.5) los pasamos a fracción exacta multiplicando por 10^k.
  if (!Number.isInteger(n) || !Number.isInteger(d)) {
    const decimals = Math.max(countDecimals(n), countDecimals(d));
    const factor = Math.pow(10, decimals);
    n = Math.round(n * factor);
    d = Math.round(d * factor);
  }
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

function countDecimals(x: number): number {
  if (Number.isInteger(x)) return 0;
  const s = x.toString();
  if (s.includes('e') || s.includes('E')) return 12;
  return (s.split('.')[1] ?? '').length;
}

export const ZERO: Frac = { n: 0, d: 1 };
export const ONE: Frac = { n: 1, d: 1 };

export const fAdd = (a: Frac, b: Frac): Frac => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const fSub = (a: Frac, b: Frac): Frac => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const fMul = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);
export const fDiv = (a: Frac, b: Frac): Frac => {
  if (b.n === 0) throw new Error('División por cero');
  return frac(a.n * b.d, a.d * b.n);
};
export const fNeg = (a: Frac): Frac => ({ n: -a.n, d: a.d });
export const fAbs = (a: Frac): Frac => ({ n: Math.abs(a.n), d: a.d });

export const isZero = (a: Frac): boolean => a.n === 0;
export const isOne = (a: Frac): boolean => a.n === 1 && a.d === 1;
export const isNeg = (a: Frac): boolean => a.n < 0;
export const isInt = (a: Frac): boolean => a.d === 1;

/** -1, 0 o 1 según a sea menor, igual o mayor que b. */
export const fCmp = (a: Frac, b: Frac): number => {
  const l = a.n * b.d;
  const r = b.n * a.d;
  return l < r ? -1 : l > r ? 1 : 0;
};
export const fEq = (a: Frac, b: Frac): boolean => fCmp(a, b) === 0;

export const toNumber = (a: Frac): number => a.n / a.d;

/** Potencia con exponente entero >= 0. */
export function fPow(a: Frac, e: number): Frac {
  if (e < 0) return fPow(fDiv(ONE, a), -e);
  let acc = ONE;
  for (let i = 0; i < e; i++) acc = fMul(acc, a);
  return acc;
}

/** "3", "-2/5", "1/2" */
export function fracToString(a: Frac): string {
  return a.d === 1 ? String(a.n) : `${a.n}/${a.d}`;
}

/** Versión LaTeX: usa \frac para que se vea como fracción de verdad. */
export function fracToLatex(a: Frac): string {
  if (a.d === 1) return String(a.n);
  return a.n < 0 ? `-\\frac{${-a.n}}{${a.d}}` : `\\frac{${a.n}}{${a.d}}`;
}

/** Aproximación decimal legible, para el modo "¿cuánto es más o menos?" */
export function fracToDecimal(a: Frac, places = 4): string {
  if (a.d === 1) return String(a.n);
  const v = toNumber(a);
  const s = v.toFixed(places).replace(/0+$/, '').replace(/\.$/, '');
  return s;
}

/** Convierte un número JS a fracción (útil para sliders). */
export const fromNumber = (x: number): Frac => frac(x);
