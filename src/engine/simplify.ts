/**
 * Simplificador de expresiones con explicación paso a paso.
 *
 * Secuencia pedagógica:
 *   1. La expresión tal cual la escribiste.
 *   2. Si hay paréntesis -> propiedad distributiva (mostrando qué se multiplicó con qué).
 *   3. Agrupación de términos semejantes (mostrando los grupos por separado).
 *   4. Suma dentro de cada grupo -> resultado.
 */

import type { Node } from './ast';
import { nodeToLatex, nodeToString } from './printer';
import {
  monomialToLatex, monomialToString, polyToLatex, polyToString, sortPoly, toPoly, varKeyPretty,
  type Monomial, type Poly,
} from './poly';
import { fAdd, isNeg, ZERO } from './frac';
import { describeDistribution, expandToTerms, expandedLatex, expandedText, hasDistributiveWork } from './expand';
import type { GroupingGroup, Solution, Step } from './types';
import { AlgebraError } from './types';

/** Cada término expandido, ya convertido a monomio. */
export interface FlatTerm {
  display: string;
  displayLatex: string;
  mono: Monomial;
  key: string;
}

export function flattenToMonomials(node: Node): FlatTerm[] {
  const terms = expandToTerms(node);
  const out: FlatTerm[] = [];
  for (const t of terms) {
    const p = toPoly(t);
    if (p.length === 0) {
      out.push({ display: '0', displayLatex: '0', mono: { coef: ZERO, vars: {} }, key: '' });
      continue;
    }
    if (p.length > 1) {
      // No debería pasar tras expandir, pero por las dudas no rompemos la app.
      p.forEach((m) => out.push(toFlat(m)));
      continue;
    }
    out.push(toFlat(p[0]!));
  }
  return out;
}

function toFlat(m: Monomial): FlatTerm {
  return {
    display: monomialToString(m),
    displayLatex: monomialToLatex(m),
    mono: m,
    key: Object.keys(m.vars)
      .sort()
      .map((k) => (m.vars[k] === 1 ? k : `${k}^${m.vars[k]}`))
      .join('*'),
  };
}

function groupLabel(key: string, pretty: string): string {
  if (key === '') return 'números sueltos (términos independientes)';
  return `términos en ${pretty}`;
}

/** Arma los grupos de términos semejantes para la visualización. */
export function buildGroups(flat: FlatTerm[]): GroupingGroup[] {
  const map = new Map<string, FlatTerm[]>();
  for (const t of flat) {
    const arr = map.get(t.key);
    if (arr) arr.push(t);
    else map.set(t.key, [t]);
  }
  const groups: GroupingGroup[] = [];
  for (const [key, terms] of map) {
    const vars = terms[0]!.mono.vars;
    const pretty = varKeyPretty(vars);
    const sumCoef = terms.reduce((acc, t) => fAdd(acc, t.mono.coef), ZERO);
    const sumMono: Monomial = { coef: sumCoef, vars };
    groups.push({
      key,
      label: groupLabel(key, pretty),
      terms: terms.map((t) => t.display),
      sum: sumCoef.n === 0 ? '0' : monomialToString(sumMono),
      sumLatex: sumCoef.n === 0 ? '0' : monomialToLatex(sumMono),
    });
  }
  // Grado mayor primero; las constantes al final.
  groups.sort((a, b) => degreeOfKey(b.key) - degreeOfKey(a.key) || a.key.localeCompare(b.key));
  return groups;
}

function degreeOfKey(key: string): number {
  if (key === '') return 0;
  return key.split('*').reduce((acc, part) => {
    const [, e] = part.split('^');
    return acc + (e ? Number(e) : 1);
  }, 0);
}

/** Texto tipo "3x + 5x" para mostrar un grupo antes de sumarlo. */
function groupExpression(g: GroupingGroup): string {
  return g.terms
    .map((t, i) => (i === 0 ? t : t.startsWith('-') ? ` - ${t.slice(1)}` : ` + ${t}`))
    .join('');
}

export function simplify(node: Node): Solution {
  const steps: Step[] = [];
  const original = nodeToString(node);
  let n = 1;

  steps.push({
    n: n++,
    title: 'La expresión de partida',
    rule: 'Lectura de la expresión',
    text: original,
    latex: nodeToLatex(node),
    explain: `Antes de tocar nada, leamos qué tenemos: ${readingOf(node)}`,
    why:
      'Simplificar no cambia el valor de la expresión: la reescribe de la forma más corta posible. ' +
      'Si reemplazás la variable por cualquier número, la expresión original y la simplificada dan exactamente lo mismo.',
    hint: 'Fijate primero si hay paréntesis. Si los hay, ese es siempre el primer trabajo.',
  });

  let working = node;

  if (hasDistributiveWork(node)) {
    const applications = describeDistribution(node);
    const flatAfter = flattenToMonomials(node);
    const afterText = joinMonomials(flatAfter);
    steps.push({
      n: n++,
      title: 'Sacamos los paréntesis (propiedad distributiva)',
      rule: 'Propiedad distributiva: a(b + c) = ab + ac',
      operation: expandedText(node),
      operationLatex: expandedLatex(node),
      text: afterText.text,
      latex: afterText.latex,
      explain:
        'Lo que está afuera del paréntesis multiplica a **cada uno** de los términos de adentro, uno por uno: ' +
        applications.join(', ') + '.',
      why:
        'La distributiva no es una regla arbitraria: es cómo funciona la multiplicación. ' +
        '3 grupos de (x + 2) objetos son 3 grupos de x más 3 grupos de 2. Contar por separado o todo junto da lo mismo. ' +
        'El error más común es multiplicar solo el primer término del paréntesis y olvidarse del resto.',
      hint: 'Multiplicá lo de afuera por el primer término, después por el segundo, y así con todos.',
    });
    working = node;
  }

  const flat = flattenToMonomials(working);
  const groups = buildGroups(flat);
  const hasWork = groups.some((g) => g.terms.length > 1);

  if (hasWork) {
    steps.push({
      n: n++,
      title: 'Juntamos los términos semejantes',
      rule: 'Solo se suman términos con la misma parte literal',
      operation: groups.map(groupExpression).map((s) => `(${s})`).join(' + '),
      operationLatex: groups
        .map((g) => `\\left(${g.terms.map((t, i) => (i === 0 ? t : t.startsWith('-') ? `- ${t.slice(1)}` : `+ ${t}`)).join(' ')}\\right)`)
        .join(' + '),
      text: polyToString(toPoly(working)),
      latex: polyToLatex(toPoly(working)),
      explain:
        'Términos semejantes son los que tienen exactamente la misma parte con letras. ' +
        groups
          .filter((g) => g.terms.length > 1)
          .map((g) => `${g.terms.join(' y ')} son semejantes, y juntos dan ${g.sum}`)
          .join('; ') +
        '.',
      why:
        'Pensalo con objetos: 3 sillas + 5 sillas = 8 sillas. Pero 3 sillas + 5 mesas no se puede escribir más corto, ' +
        'porque no son la misma cosa. La "x" funciona igual: 3x + 5x = 8x, pero 3x + 5 se queda así, ' +
        'porque x y 1 no son la misma cantidad. Y ojo: x y x² tampoco son semejantes.',
      hint: 'Marcá con el mismo color todos los términos que tengan la misma letra con el mismo exponente.',
      visual: {
        type: 'grouping',
        groups,
        caption: 'Cada columna es un grupo de términos semejantes. Solo se suma dentro de cada columna.',
      },
    });
  }

  const result = toPoly(working);
  const resultText = polyToString(result);

  if (steps.length === 1) {
    steps.push({
      n: n++,
      title: 'Ya estaba simplificada',
      rule: 'Forma reducida',
      text: resultText,
      latex: polyToLatex(result),
      explain: 'No hay paréntesis que sacar ni términos semejantes que juntar: la expresión ya está en su forma más corta.',
      why: 'Una expresión está simplificada cuando no queda ningún par de términos con la misma parte literal ni ningún paréntesis pendiente.',
      hint: 'Revisá igual: ¿hay dos términos con la misma letra y el mismo exponente?',
    });
  }

  return {
    input: original,
    inputLatex: nodeToLatex(node),
    steps,
    kind: 'expression',
    result: resultText,
    resultLatex: polyToLatex(result),
    interpretation: interpretExpression(result, original),
  };
}

function joinMonomials(flat: FlatTerm[]): { text: string; latex: string } {
  if (flat.length === 0) return { text: '0', latex: '0' };
  let text = '';
  let latex = '';
  flat.forEach((t, i) => {
    const negative = isNeg(t.mono.coef);
    const body = negative ? t.display.slice(1) : t.display;
    const bodyL = negative ? t.displayLatex.slice(1) : t.displayLatex;
    if (i === 0) {
      text += negative ? `-${body}` : body;
      latex += negative ? `-${bodyL}` : bodyL;
    } else {
      text += negative ? ` - ${body}` : ` + ${body}`;
      latex += negative ? ` - ${bodyL}` : ` + ${bodyL}`;
    }
  });
  return { text, latex };
}

function readingOf(node: Node): string {
  const flat = flattenToMonomials(node);
  const n = flat.length;
  if (n === 1) return 'un solo término.';
  return `${n} términos sumándose o restándose.`;
}

function interpretExpression(p: Poly, original: string): string {
  const sorted = sortPoly(p);
  if (sorted.length === 0) return `Todo se cancela: ${original} vale 0 para cualquier valor de la variable.`;
  if (sorted.length === 1 && Object.keys(sorted[0]!.vars).length === 0) {
    return `La expresión no depende de ninguna variable: siempre vale ${polyToString(p)}.`;
  }
  return (
    `Quedaron ${sorted.length} término${sorted.length > 1 ? 's' : ''} que ya no se pueden juntar más. ` +
    `Esto significa que ${original} y ${polyToString(p)} valen exactamente lo mismo para cualquier número que le pongas a la variable.`
  );
}

/** Punto de entrada seguro: convierte errores internos en mensajes útiles. */
export function safeSimplify(node: Node): Solution {
  try {
    return simplify(node);
  } catch (e) {
    throw new AlgebraError(
      e instanceof Error ? e.message : 'No pude simplificar esa expresión.',
      'Probá con algo como 3x + 5x - 2 + 7 o 2(x + 3) - 4.',
    );
  }
}
