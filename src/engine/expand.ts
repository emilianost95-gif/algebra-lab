/**
 * Expansión (propiedad distributiva) conservando la forma intermedia.
 *
 * La gracia está en el paso intermedio. Si `2(x + 3)` se convirtiera directamente
 * en `2x + 6`, el estudiante no ve de dónde salió el 6. Por eso `expandToTerms`
 * devuelve `[2·x, 2·3]`: primero se muestra *qué se multiplicó con qué*, y recién
 * después se hacen las cuentas.
 */

import type { Node } from './ast';
import { add, div, mul, neg, num, pow } from './ast';
import { ONE, frac } from './frac';
import { nodeToString, nodeToLatex } from './printer';

/**
 * Devuelve la expresión como lista plana de términos, con los productos ya
 * repartidos pero **sin resolver** (se ve `2·3`, no `6`).
 */
export function expandToTerms(n: Node): Node[] {
  switch (n.kind) {
    case 'num':
    case 'var':
      return [n];

    case 'add':
      return n.terms.flatMap(expandToTerms);

    case 'neg':
      return expandToTerms(n.arg).map((t) => negateTerm(t));

    case 'div': {
      const den = n.den;
      return expandToTerms(n.num).map((t) => div(t, den));
    }

    case 'pow': {
      if (n.exp === 0) return [num(ONE)];
      const baseTerms = expandToTerms(n.base);
      if (baseTerms.length === 1 && n.base.kind !== 'add') return [n];
      let acc = baseTerms;
      for (let i = 1; i < n.exp; i++) acc = cross(acc, baseTerms);
      return acc;
    }

    case 'mul': {
      let acc: Node[] = [num(ONE)];
      let first = true;
      for (const f of n.factors) {
        const terms = expandToTerms(f);
        if (first) {
          acc = terms;
          first = false;
        } else {
          acc = cross(acc, terms);
        }
      }
      return acc;
    }
  }
}

function cross(a: Node[], b: Node[]): Node[] {
  const out: Node[] = [];
  for (const x of a) {
    for (const y of b) out.push(multiplyTerms(x, y));
  }
  return out;
}

/** Multiplica dos términos manteniendo el signo afuera para que se lea bien. */
function multiplyTerms(a: Node, b: Node): Node {
  const [sa, ua] = stripSign(a);
  const [sb, ub] = stripSign(b);
  const product = mul(ua, ub);
  return sa * sb < 0 ? neg(product) : product;
}

function stripSign(n: Node): [number, Node] {
  if (n.kind === 'neg') {
    const [s, inner] = stripSign(n.arg);
    return [-s, inner];
  }
  if (n.kind === 'num' && n.value.n < 0) {
    return [-1, num(frac(-n.value.n, n.value.d))];
  }
  return [1, n];
}

function negateTerm(n: Node): Node {
  const [s, inner] = stripSign(n);
  return s < 0 ? inner : neg(inner);
}

/** ¿Vale la pena mostrar un paso de distributiva para esta expresión? */
export function hasDistributiveWork(n: Node): boolean {
  switch (n.kind) {
    case 'num':
    case 'var':
      return false;
    case 'neg':
      return n.arg.kind === 'add' || hasDistributiveWork(n.arg);
    case 'add':
      return n.terms.some(hasDistributiveWork);
    case 'div':
      return n.num.kind === 'add' || hasDistributiveWork(n.num);
    case 'pow':
      return (n.base.kind === 'add' && n.exp >= 2) || hasDistributiveWork(n.base);
    case 'mul':
      return n.factors.some((f) => f.kind === 'add') || n.factors.some(hasDistributiveWork);
  }
}

/**
 * Describe en palabras cada aplicación de la distributiva que se hizo.
 * Ej: `2(x + 3)` -> ["2 · x", "2 · 3"]
 */
export function describeDistribution(n: Node): string[] {
  const found: string[] = [];
  walk(n);
  return found;

  function walk(node: Node) {
    if (node.kind === 'mul') {
      const sumFactor = node.factors.find((f) => f.kind === 'add');
      if (sumFactor && sumFactor.kind === 'add') {
        const others = node.factors.filter((f) => f !== sumFactor);
        const outside = others.length ? nodeToString(mul(...others)) : '1';
        sumFactor.terms.forEach((t) => {
          found.push(`${outside} · ${nodeToString(t)}`);
        });
      }
      node.factors.forEach(walk);
      return;
    }
    if (node.kind === 'pow' && node.base.kind === 'add' && node.exp >= 2) {
      found.push(`${nodeToString(node.base)} multiplicado por sí mismo ${node.exp} veces`);
      return;
    }
    if (node.kind === 'add') node.terms.forEach(walk);
    if (node.kind === 'neg') walk(node.arg);
    if (node.kind === 'div') walk(node.num);
  }
}

/** AST resultante de expandir, listo para imprimir el paso intermedio. */
export function expandedNode(n: Node): Node {
  return add(...expandToTerms(n));
}

export const expandedText = (n: Node): string => nodeToString(expandedNode(n));
export const expandedLatex = (n: Node): string => nodeToLatex(expandedNode(n));

/** Reexportado por comodidad para quien arma pasos de productos notables. */
export { pow };
