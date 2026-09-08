/**
 * Detector de errores comunes.
 *
 * Cómo funciona: dado el renglón anterior y el que escribió el estudiante,
 *
 *   1. Se comprueba si ambos son **equivalentes** (misma solución). Si lo son, está bien
 *      aunque el camino no sea el que la app hubiera elegido.
 *   2. Si no lo son, se prueba un catálogo de "transformaciones equivocadas" típicas.
 *      Si alguna reproduce EXACTAMENTE lo que escribió, sabemos qué error cometió
 *      y podemos explicárselo con precisión en vez de decir "incorrecto".
 *
 * Decirle a alguien "está mal" no enseña nada. Decirle "pasaste el +5 al otro lado sin
 * cambiarle el signo, y eso pasa porque en realidad se resta 5 en ambos lados" sí.
 */

import type { Relation } from './ast';
import { collectVars } from './ast';
import { fAdd, fAbs, fDiv, fMul, fNeg, fSub, fracToString, isZero, ZERO, type Frac } from './frac';
import { coefOf, constantOf, polyDegree, polyEqual, polySub, polyToString, toPoly } from './poly';
import { hasDistributiveWork } from './expand';
import { parseAny } from './parser';
import { nodeToString, REL_TEXT } from './printer';

export type Severity = 'ok' | 'warn' | 'error';

export interface Diagnosis {
  severity: Severity;
  /** título corto, tipo "Error de signo al pasar un término" */
  title: string;
  /** qué pasó, en lenguaje simple */
  message: string;
  /** la regla que se rompió */
  rule?: string;
  /** cómo se escribe correctamente */
  correction?: string[];
  /** el renglón correcto */
  correctLine?: string;
}

interface Linear {
  a: Frac; // coef de la incógnita, lado izquierdo
  b: Frac; // término independiente, lado izquierdo
  c: Frac; // coef de la incógnita, lado derecho
  d: Frac; // término independiente, lado derecho
}

function toLinear(rel: Relation, v: string): Linear | null {
  const L = toPoly(rel.left);
  const R = toPoly(rel.right);
  if (polyDegree(L) > 1 || polyDegree(R) > 1) return null;
  return { a: coefOf(L, v), b: constantOf(L), c: coefOf(R, v), d: constantOf(R) };
}

const sameLinear = (x: Linear, y: Linear) =>
  isZero(fSub(x.a, y.a)) && isZero(fSub(x.b, y.b)) && isZero(fSub(x.c, y.c)) && isZero(fSub(x.d, y.d));

/** ¿Dos ecuaciones tienen exactamente el mismo conjunto solución? */
export function areEquivalent(r1: Relation, r2: Relation): boolean {
  if (r1.op !== r2.op) return false;
  const d1 = polySub(toPoly(r1.left), toPoly(r1.right));
  const d2 = polySub(toPoly(r2.left), toPoly(r2.right));
  if (polyEqual(d1, d2)) return true;
  if (d1.length === 0 || d2.length === 0) return false;
  // Proporcionalidad: 2x - 10 = 0 y x - 5 = 0 describen lo mismo.
  const k = fDiv(d1[0]!.coef, d2[0]!.coef);
  const scaled = d2.map((m) => ({ coef: fMul(m.coef, k), vars: m.vars }));
  if (!polyEqual(d1, scaled)) return false;
  // En una desigualdad, multiplicar por un negativo cambia el sentido: no es equivalente.
  if (r1.op !== '=' && k.n < 0) return false;
  return true;
}

/** Un lado de la ecuación como texto: "2x + 5". */
const sideText = (co: Frac, k: Frac, v: string) => {
  const parts: string[] = [];
  if (!isZero(co)) parts.push(co.n === 1 && co.d === 1 ? v : co.n === -1 && co.d === 1 ? `-${v}` : `${fracToString(co)}${v}`);
  if (!isZero(k) || parts.length === 0) {
    if (parts.length === 0) parts.push(fracToString(k));
    else parts.push(k.n < 0 ? `- ${fracToString(fAbs(k))}` : `+ ${fracToString(k)}`);
  }
  return parts.join(' ');
};

const leftText = (l: Linear, v: string) => sideText(l.a, l.b, v);
const rightText = (l: Linear, v: string) => sideText(l.c, l.d, v);

/** La relación completa: "2x + 5 = 15". */
const cmpText = (l: Linear, op: string, v: string) => `${leftText(l, v)} ${op} ${rightText(l, v)}`;

/**
 * Compara el paso que escribió el estudiante contra el paso anterior.
 */
export function checkStep(previousInput: string, userInput: string): Diagnosis {
  let prev: Relation;
  let user: Relation;

  try {
    const p = parseAny(previousInput);
    if (!p.relation) return { severity: 'error', title: 'Falta el signo =', message: 'El renglón anterior tiene que ser una ecuación.' };
    prev = p.relation;
  } catch (e) {
    return { severity: 'error', title: 'No pude leer el renglón anterior', message: e instanceof Error ? e.message : '' };
  }

  try {
    const u = parseAny(userInput);
    if (!u.relation) {
      return {
        severity: 'error',
        title: 'Falta el signo "="',
        message:
          'Escribiste una expresión, no una ecuación. Cada renglón de la resolución tiene que seguir siendo una igualdad completa, con los dos lados.',
        correction: ['Acordate de que trabajamos siempre con los dos lados: si tocás uno, tocás el otro.'],
      };
    }
    user = u.relation;
  } catch (e) {
    return {
      severity: 'error',
      title: 'No entiendo lo que escribiste',
      message: e instanceof Error ? e.message : 'Revisá la escritura.',
    };
  }

  if (areEquivalent(prev, user)) {
    return {
      severity: 'ok',
      title: '¡Bien! Este paso es correcto',
      message:
        'La ecuación que escribiste tiene exactamente la misma solución que la anterior. ' +
        'Eso quiere decir que la transformación que hiciste es legal.',
      rule: 'Ecuaciones equivalentes: dos ecuaciones son equivalentes si tienen el mismo conjunto solución.',
    };
  }

  const vars = [...new Set([...collectVars(prev.left), ...collectVars(prev.right)])];
  const v = vars[0] ?? 'x';
  const P = toLinear(prev, v);
  const U = toLinear(user, v);

  if (P && U) {
    const diagnosis = diagnoseLinear(P, U, v, prev.op);
    if (diagnosis) return diagnosis;
  }

  // Distributiva mal aplicada
  if (hasDistributiveWork(prev.left) || hasDistributiveWork(prev.right)) {
    return {
      severity: 'error',
      title: 'Revisá la distributiva',
      message:
        'El resultado no coincide con el original. El error más común al sacar paréntesis es multiplicar solo el primer término de adentro ' +
        'y olvidarse del resto, o perder el signo cuando lo que está afuera es negativo.',
      rule: 'a(b + c) = ab + ac  —  todos los términos de adentro, sin excepción.',
      correction: [
        'Multiplicá lo de afuera por cada término de adentro, uno por uno.',
        'Si lo de afuera es negativo, TODOS los signos de adentro se dan vuelta: -(x - 3) = -x + 3.',
      ],
      correctLine: `${polyToString(toPoly(prev.left))} ${REL_TEXT[prev.op]} ${polyToString(toPoly(prev.right))}`,
    };
  }

  return {
    severity: 'error',
    title: 'Este paso cambia la solución',
    message:
      `La ecuación anterior y la que escribiste no tienen la misma solución, así que en algún punto se rompió el equilibrio. ` +
      'Repasá: ¿la operación que hiciste la aplicaste a los DOS lados completos?',
    rule: 'Toda transformación válida se aplica a los dos lados enteros.',
    correction: [
      'Escribí el renglón intermedio con la operación explícita en ambos lados. Ahí casi siempre aparece el error solo.',
    ],
  };
}

function diagnoseLinear(P: Linear, U: Linear, v: string, op: Relation['op']): Diagnosis | null {
  const o = REL_TEXT[op];

  // --- 1. Pasó el término independiente sin cambiarle el signo ---------------
  if (!isZero(P.b)) {
    const wrong: Linear = { a: P.a, b: ZERO, c: P.c, d: fAdd(P.d, P.b) };
    const right: Linear = { a: P.a, b: ZERO, c: P.c, d: fSub(P.d, P.b) };
    if (sameLinear(U, wrong)) {
      const abs = fracToString(fAbs(P.b));
      const wasPositive = P.b.n > 0;
      return {
        severity: 'error',
        title: 'Error de signo al pasar el término al otro lado',
        message:
          `Sacaste el ${wasPositive ? '+' : '-'}${abs} del lado izquierdo pero lo escribiste del lado derecho ${wasPositive ? 'sumando' : 'restando'} igual. ` +
          `"Pasar de lado" no es una operación real: lo que ocurre de verdad es que se ${wasPositive ? 'resta' : 'suma'} ${abs} en AMBOS lados. ` +
          `Del lado izquierdo se cancela, y del derecho ${wasPositive ? 'se resta' : 'se suma'}.`,
        rule: 'Propiedad uniforme: si a = b, entonces a - k = b - k.',
        correction: [
          cmpText(P, o, v),
          `${leftText(P, v)} ${wasPositive ? '-' : '+'} ${abs} ${o} ${rightText(P, v)} ${wasPositive ? '-' : '+'} ${abs}`,
          cmpText(right, o, v),
        ],
        correctLine: cmpText(right, o, v),
      };
    }
  }

  // --- 2. Pasó el término con incógnita sin cambiarle el signo ---------------
  if (!isZero(P.c)) {
    const wrong: Linear = { a: fAdd(P.a, P.c), b: P.b, c: ZERO, d: P.d };
    const right: Linear = { a: fSub(P.a, P.c), b: P.b, c: ZERO, d: P.d };
    if (sameLinear(U, wrong)) {
      return {
        severity: 'error',
        title: `Error de signo al juntar las ${v}`,
        message:
          `Moviste el término ${fracToString(P.c)}${v} al lado izquierdo pero lo sumaste en vez de restarlo. ` +
          `Para que desaparezca del lado derecho hay que restarlo, y esa misma resta se aplica al lado izquierdo.`,
        rule: 'Propiedad uniforme de la igualdad.',
        correction: [
          cmpText(P, o, v),
          `${leftText(P, v)} - ${fracToString(P.c)}${v} ${o} ${rightText(P, v)} - ${fracToString(P.c)}${v}`,
          cmpText(right, o, v),
        ],
        correctLine: cmpText(right, o, v),
      };
    }
  }

  // --- 3. Aplicó la operación en un solo lado -------------------------------
  if (!isZero(P.b)) {
    const onlyLeft: Linear = { a: P.a, b: ZERO, c: P.c, d: P.d };
    if (sameLinear(U, onlyLeft)) {
      return {
        severity: 'error',
        title: 'Hiciste la operación en un solo lado',
        message:
          `Eliminaste el ${fracToString(P.b)} del lado izquierdo, pero el lado derecho quedó igual. ` +
          'Es como sacarle un kilo a un solo platillo de la balanza: se desequilibra y la ecuación deja de ser la misma.',
        rule: 'Lo que hago de un lado, lo hago del otro. Siempre.',
        correction: [
          cmpText(P, o, v),
          `${leftText(P, v)} - ${fracToString(fAbs(P.b))} ${o} ${rightText(P, v)} - ${fracToString(fAbs(P.b))}`,
          cmpText({ a: P.a, b: ZERO, c: P.c, d: fSub(P.d, P.b) }, o, v),
        ],
        correctLine: cmpText({ a: P.a, b: ZERO, c: P.c, d: fSub(P.d, P.b) }, o, v),
      };
    }
  }

  // --- 4. Dividió solo un lado ----------------------------------------------
  if (!isZero(P.a) && Math.abs(P.a.n) !== 1) {
    const dividedLeftOnly: Linear = { a: fDiv(P.a, P.a), b: fDiv(P.b, P.a), c: P.c, d: P.d };
    const dividedRightOnly: Linear = { a: P.a, b: P.b, c: P.c, d: fDiv(P.d, P.a) };
    const dividedPartial: Linear = { a: fDiv(P.a, P.a), b: P.b, c: P.c, d: fDiv(P.d, P.a) };

    if (sameLinear(U, dividedLeftOnly) || sameLinear(U, dividedRightOnly)) {
      return {
        severity: 'error',
        title: 'Dividiste un solo lado',
        message:
          `Dividiste por ${fracToString(P.a)} de un lado nada más. La división, como la suma y la resta, tiene que aplicarse a los dos lados completos.`,
        rule: 'Si a = b, entonces a ÷ k = b ÷ k (con k ≠ 0).',
        correction: [
          `${cmpText(P, o, v)} → dividí AMBOS lados por ${fracToString(P.a)}`,
        ],
      };
    }

    if (sameLinear(U, dividedPartial)) {
      return {
        severity: 'error',
        title: 'Dividiste solo una parte del lado izquierdo',
        message:
          `Dividiste el ${fracToString(P.a)}${v} por ${fracToString(P.a)} pero dejaste el ${fracToString(P.b)} sin dividir. ` +
          'Cuando dividís un lado entero, cada término de ese lado se divide, no solo el primero.',
        rule: '(a + b) ÷ k = a÷k + b÷k',
        correction: [
          'Primero eliminá el término independiente con una resta, y recién después dividí. Es mucho más simple:',
          cmpText(P, o, v),
          cmpText({ a: P.a, b: ZERO, c: P.c, d: fSub(P.d, P.b) }, o, v),
        ],
      };
    }
  }

  // --- 5. Restó donde había que dividir -------------------------------------
  if (!isZero(P.a) && isZero(P.b)) {
    const subtractedCoef: Linear = { a: ZERO, b: ZERO, c: P.c, d: fSub(P.d, P.a) };
    if (sameLinear(U, subtractedCoef)) {
      return {
        severity: 'error',
        title: 'Confundiste multiplicación con suma',
        message:
          `${fracToString(P.a)}${v} no es "${fracToString(P.a)} más ${v}": es "${fracToString(P.a)} por ${v}". ` +
          `Por eso restar ${fracToString(P.a)} no lo elimina. Una multiplicación se deshace dividiendo.`,
        rule: 'Cada operación se deshace con su inversa: suma ↔ resta, multiplicación ↔ división.',
        correction: [
          cmpText(P, o, v),
          `${fracToString(P.a)}${v} ÷ ${fracToString(P.a)} ${o} ${fracToString(P.d)} ÷ ${fracToString(P.a)}`,
          `${v} ${o} ${fracToString(fDiv(P.d, P.a))}`,
        ],
        correctLine: `${v} ${o} ${fracToString(fDiv(P.d, P.a))}`,
      };
    }
  }

  // --- 6. Sumó términos no semejantes ---------------------------------------
  if (!isZero(P.a) && !isZero(P.b)) {
    const merged: Linear = { a: fAdd(P.a, P.b), b: ZERO, c: P.c, d: P.d };
    if (sameLinear(U, merged)) {
      return {
        severity: 'error',
        title: 'Sumaste términos que no son semejantes',
        message:
          `Juntaste ${fracToString(P.a)}${v} con ${fracToString(P.b)} como si fueran la misma cosa, pero no lo son: ` +
          `uno cuenta cantidades de ${v} y el otro cuenta unidades sueltas. Es como sumar 3 sillas + 5 mesas y decir "8 sillas".`,
        rule: 'Solo se suman términos con exactamente la misma parte literal.',
        correction: [
          `${fracToString(P.a)}${v} + ${fracToString(P.b)} se queda así: no se puede acortar más.`,
        ],
      };
    }
  }

  // --- 7. Cambió el sentido de la desigualdad sin motivo --------------------
  if (op !== '=') {
    return {
      severity: 'error',
      title: 'Revisá el sentido de la desigualdad',
      message:
        'En una inecuación, el signo solo se da vuelta cuando multiplicás o dividís por un número NEGATIVO. ' +
        'Sumar o restar nunca lo cambia.',
      rule: 'Si a < b y k < 0, entonces a·k > b·k.',
    };
  }

  return null;
}

/** Comprueba si un valor propuesto resuelve la ecuación (para el modo práctica). */
export function verifySolution(rel: Relation, value: Frac, v: string): { ok: boolean; left: Frac; right: Frac } {
  const sub = (p: ReturnType<typeof toPoly>) =>
    p.reduce((acc, m) => {
      let t = m.coef;
      const e = m.vars[v] ?? 0;
      for (let i = 0; i < e; i++) t = fMul(t, value);
      return fAdd(acc, t);
    }, ZERO);
  const left = sub(toPoly(rel.left));
  const right = sub(toPoly(rel.right));
  return { ok: isZero(fSub(left, right)), left, right };
}

/** Utilidad para la UI: texto plano de una relación ya parseada. */
export const relationText = (r: Relation) => `${nodeToString(r.left)} ${REL_TEXT[r.op]} ${nodeToString(r.right)}`;

export const __errorsTest = { toLinear, fNeg };
