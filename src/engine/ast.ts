/**
 * Árbol de sintaxis abstracta (AST) de una expresión algebraica.
 *
 * El AST guarda la expresión *tal como la escribió el usuario*: `2(x + 3)` sigue
 * teniendo un paréntesis. Eso es fundamental para enseñar, porque el primer paso
 * pedagógico es justamente "acá hay un paréntesis, apliquemos la distributiva".
 * Si normalizáramos todo de entrada, perderíamos el paso que queremos explicar.
 */

import type { Frac } from './frac';

export type Node =
  | { kind: 'num'; value: Frac }
  | { kind: 'var'; name: string }
  | { kind: 'add'; terms: Node[] }
  | { kind: 'mul'; factors: Node[] }
  | { kind: 'neg'; arg: Node }
  | { kind: 'div'; num: Node; den: Node }
  | { kind: 'pow'; base: Node; exp: number };

export type RelOp = '=' | '<' | '>' | '<=' | '>=';

export interface Relation {
  left: Node;
  right: Node;
  op: RelOp;
}

export const num = (value: Frac): Node => ({ kind: 'num', value });
export const variable = (name: string): Node => ({ kind: 'var', name });
export const add = (...terms: Node[]): Node => (terms.length === 1 ? terms[0]! : { kind: 'add', terms });
export const mul = (...factors: Node[]): Node =>
  factors.length === 1 ? factors[0]! : { kind: 'mul', factors };
export const neg = (arg: Node): Node => ({ kind: 'neg', arg });
export const div = (n: Node, d: Node): Node => ({ kind: 'div', num: n, den: d });
export const pow = (base: Node, exp: number): Node => ({ kind: 'pow', base, exp });

/** Recorre el AST y devuelve todos los nombres de variable que aparecen. */
export function collectVars(node: Node, out = new Set<string>()): Set<string> {
  switch (node.kind) {
    case 'num':
      break;
    case 'var':
      out.add(node.name);
      break;
    case 'add':
      node.terms.forEach((t) => collectVars(t, out));
      break;
    case 'mul':
      node.factors.forEach((f) => collectVars(f, out));
      break;
    case 'neg':
      collectVars(node.arg, out);
      break;
    case 'div':
      collectVars(node.num, out);
      collectVars(node.den, out);
      break;
    case 'pow':
      collectVars(node.base, out);
      break;
  }
  return out;
}

/** ¿Hay algún paréntesis "real" que valga la pena distribuir? */
export function needsExpansion(node: Node): boolean {
  switch (node.kind) {
    case 'num':
    case 'var':
      return false;
    case 'neg':
      return node.arg.kind === 'add' || needsExpansion(node.arg);
    case 'add':
      return node.terms.some(needsExpansion);
    case 'div':
      return needsExpansion(node.num) || needsExpansion(node.den);
    case 'pow':
      return node.base.kind === 'add' || needsExpansion(node.base);
    case 'mul':
      // Un producto necesita distribuirse si al menos un factor es una suma.
      if (node.factors.some((f) => f.kind === 'add')) return true;
      return node.factors.some(needsExpansion);
  }
}

/** Cuenta cuántas operaciones tiene la expresión (para medir dificultad). */
export function complexity(node: Node): number {
  switch (node.kind) {
    case 'num':
    case 'var':
      return 1;
    case 'neg':
      return 1 + complexity(node.arg);
    case 'pow':
      return 1 + complexity(node.base);
    case 'div':
      return 1 + complexity(node.num) + complexity(node.den);
    case 'add':
      return node.terms.reduce((a, t) => a + complexity(t), 0);
    case 'mul':
      return node.factors.reduce((a, t) => a + complexity(t), 0);
  }
}
