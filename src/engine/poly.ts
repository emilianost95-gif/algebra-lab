/**
 * Representación de polinomios como suma de monomios.
 *
 * Un monomio es un coeficiente por un conjunto de variables elevadas a exponentes:
 *   -3x²y   ->   { coef: -3, vars: { x: 2, y: 1 } }
 *   7       ->   { coef: 7,  vars: {} }
 *
 * Esta es la forma "canónica": dos expresiones son equivalentes si y solo si su
 * polinomio es idéntico. Sobre eso se apoyan el simplificador, el solucionador y
 * el detector de errores.
 */

import type { Frac } from './frac';
import {
  fAdd, fMul, fNeg, fDiv, fPow, frac, isZero, isOne, isNeg, fracToString, fracToLatex, ONE, ZERO,
} from './frac';
import type { Node } from './ast';

export interface Monomial {
  coef: Frac;
  /** { x: 2 } significa x². Nunca guarda exponente 0. */
  vars: Record<string, number>;
}

export type Poly = Monomial[];

/** Clave canónica de la parte literal: "x^2*y". El constante es "". */
export function varKey(vars: Record<string, number>): string {
  return Object.keys(vars)
    .sort()
    .filter((k) => vars[k] !== 0)
    .map((k) => (vars[k] === 1 ? k : `${k}^${vars[k]}`))
    .join('*');
}

/** Versión legible de la parte literal: "x²y". */
export function varKeyPretty(vars: Record<string, number>): string {
  const sup = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
  return Object.keys(vars)
    .sort()
    .filter((k) => vars[k] !== 0)
    .map((k) => {
      const e = vars[k]!;
      if (e === 1) return k;
      return k + String(e).split('').map((d) => sup[Number(d)]).join('');
    })
    .join('');
}

export const constPoly = (c: Frac): Poly => (isZero(c) ? [] : [{ coef: c, vars: {} }]);
export const varPoly = (name: string): Poly => [{ coef: ONE, vars: { [name]: 1 } }];

/** Suma polinomios agrupando monomios con la misma parte literal. */
export function polyAdd(a: Poly, b: Poly): Poly {
  const map = new Map<string, Monomial>();
  for (const m of [...a, ...b]) {
    const k = varKey(m.vars);
    const prev = map.get(k);
    if (prev) prev.coef = fAdd(prev.coef, m.coef);
    else map.set(k, { coef: m.coef, vars: { ...m.vars } });
  }
  return [...map.values()].filter((m) => !isZero(m.coef));
}

export const polyNeg = (a: Poly): Poly => a.map((m) => ({ coef: fNeg(m.coef), vars: { ...m.vars } }));
export const polySub = (a: Poly, b: Poly): Poly => polyAdd(a, polyNeg(b));

export function polyMul(a: Poly, b: Poly): Poly {
  const out: Poly = [];
  for (const x of a) {
    for (const y of b) {
      const vars: Record<string, number> = { ...x.vars };
      for (const k of Object.keys(y.vars)) vars[k] = (vars[k] ?? 0) + y.vars[k]!;
      out.push({ coef: fMul(x.coef, y.coef), vars });
    }
  }
  return polyAdd(out, []);
}

export function polyScale(a: Poly, k: Frac): Poly {
  if (isZero(k)) return [];
  return a.map((m) => ({ coef: fMul(m.coef, k), vars: { ...m.vars } }));
}

export function polyPow(a: Poly, e: number): Poly {
  let acc: Poly = constPoly(ONE);
  for (let i = 0; i < e; i++) acc = polyMul(acc, a);
  return acc;
}

/** Divide por un polinomio que debe ser una constante (o un monomio). */
export function polyDiv(a: Poly, b: Poly): Poly {
  if (b.length === 0) throw new Error('No se puede dividir por cero.');
  if (b.length !== 1) {
    throw new Error(
      'Por ahora Álgebra Lab solo divide por un número o por un monomio (por ejemplo /2 o /x), no por una suma.',
    );
  }
  const d = b[0]!;
  return a.map((m) => {
    const vars: Record<string, number> = { ...m.vars };
    for (const k of Object.keys(d.vars)) {
      vars[k] = (vars[k] ?? 0) - d.vars[k]!;
      if (vars[k] === 0) delete vars[k];
      if (vars[k]! < 0) throw new Error('Esa división genera una variable en el denominador.');
    }
    return { coef: fDiv(m.coef, d.coef), vars };
  });
}

/** Convierte un AST a su polinomio canónico. */
export function toPoly(node: Node): Poly {
  switch (node.kind) {
    case 'num':
      return constPoly(node.value);
    case 'var':
      return varPoly(node.name);
    case 'neg':
      return polyNeg(toPoly(node.arg));
    case 'add':
      return node.terms.reduce<Poly>((acc, t) => polyAdd(acc, toPoly(t)), []);
    case 'mul':
      return node.factors.reduce<Poly>((acc, f) => polyMul(acc, toPoly(f)), constPoly(ONE));
    case 'div':
      return polyDiv(toPoly(node.num), toPoly(node.den));
    case 'pow':
      return polyPow(toPoly(node.base), node.exp);
  }
}

// ---------------------------------------------------------------------------
// Consultas
// ---------------------------------------------------------------------------

export function polyVars(p: Poly): string[] {
  const s = new Set<string>();
  p.forEach((m) => Object.keys(m.vars).forEach((k) => s.add(k)));
  return [...s].sort();
}

export function totalDegree(m: Monomial): number {
  return Object.values(m.vars).reduce((a, b) => a + b, 0);
}

export function polyDegree(p: Poly): number {
  return p.reduce((max, m) => Math.max(max, totalDegree(m)), 0);
}

/** Coeficiente de x^e (con una sola variable). */
export function coefOf(p: Poly, name: string, exp = 1): Frac {
  const m = p.find((t) => (t.vars[name] ?? 0) === exp && Object.keys(t.vars).every((k) => k === name));
  return m ? m.coef : ZERO;
}

/** Término independiente. */
export function constantOf(p: Poly): Frac {
  const m = p.find((t) => Object.keys(t.vars).length === 0);
  return m ? m.coef : ZERO;
}

export const isZeroPoly = (p: Poly): boolean => p.length === 0;

export function polyEqual(a: Poly, b: Poly): boolean {
  return isZeroPoly(polySub(a, b));
}

/** Evalúa el polinomio en unos valores dados. */
export function evalPoly(p: Poly, values: Record<string, Frac>): Frac {
  let acc = ZERO;
  for (const m of p) {
    let term = m.coef;
    for (const k of Object.keys(m.vars)) {
      const v = values[k];
      if (v === undefined) throw new Error(`Falta el valor de ${k}`);
      term = fMul(term, fPow(v, m.vars[k]!));
    }
    acc = fAdd(acc, term);
  }
  return acc;
}

export function evalPolyNumber(p: Poly, values: Record<string, number>): number {
  let acc = 0;
  for (const m of p) {
    let term = m.coef.n / m.coef.d;
    for (const k of Object.keys(m.vars)) term *= Math.pow(values[k] ?? 0, m.vars[k]!);
    acc += term;
  }
  return acc;
}

// ---------------------------------------------------------------------------
// Ordenamiento y presentación
// ---------------------------------------------------------------------------

/** Ordena: mayor grado primero, y a igual grado por orden alfabético. */
export function sortPoly(p: Poly): Poly {
  return [...p].sort((a, b) => {
    const d = totalDegree(b) - totalDegree(a);
    if (d !== 0) return d;
    return varKey(a.vars).localeCompare(varKey(b.vars));
  });
}

function monomialBody(m: Monomial, latex: boolean): string {
  const literal = latex
    ? Object.keys(m.vars)
        .sort()
        .map((k) => (m.vars[k] === 1 ? k : `${k}^{${m.vars[k]}}`))
        .join('')
    : varKeyPretty(m.vars);

  // El signo lo pone quien une los términos (para escribir " - 9" y no " - -9").
  const c = m.coef;
  const abs = { n: Math.abs(c.n), d: c.d };
  if (literal === '') return latex ? fracToLatex(abs) : fracToString(abs);

  if (isOne(abs)) return literal;
  if (latex) {
    return abs.d === 1 ? `${abs.n}${literal}` : `\\frac{${abs.n}}{${abs.d}}${literal}`;
  }
  return abs.d === 1 ? `${abs.n}${literal}` : `(${abs.n}/${abs.d})${literal}`;
}

function joinTerms(p: Poly, latex: boolean): string {
  const sorted = sortPoly(p);
  if (sorted.length === 0) return '0';
  let out = '';
  sorted.forEach((m, i) => {
    const negative = isNeg(m.coef);
    if (i === 0) out += negative ? '-' : '';
    else out += negative ? ' - ' : ' + ';
    out += monomialBody(m, latex);
  });
  return out;
}

/** "3x² - 2x + 5" */
export const polyToString = (p: Poly): string => joinTerms(p, false);
/** "3x^{2} - 2x + 5" listo para KaTeX */
export const polyToLatex = (p: Poly): string => joinTerms(p, true);

/** Texto de un monomio suelto, con su signo: "-3x" */
export function monomialToString(m: Monomial): string {
  return (isNeg(m.coef) ? '-' : '') + monomialBody(m, false);
}
export function monomialToLatex(m: Monomial): string {
  return (isNeg(m.coef) ? '-' : '') + monomialBody(m, true);
}

/** Un número suelto como polinomio, para comodidad. */
export const numPoly = (n: number, d = 1): Poly => constPoly(frac(n, d));
