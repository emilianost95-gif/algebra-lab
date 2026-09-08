/**
 * Sistemas de dos ecuaciones con dos incógnitas.
 *
 * Se resuelve por reducción (eliminación) porque es el método que mejor se lleva
 * con la idea de "operar en ambos lados": multiplicar una ecuación entera por un
 * número no cambia sus soluciones, y sumar dos ecuaciones verdaderas da otra
 * ecuación verdadera.
 *
 * La interpretación geométrica (dos rectas que se cruzan) se devuelve siempre,
 * porque es la que hace que el concepto "se entienda" y no solo "se calcule".
 */

import type { Relation } from './ast';
import { collectVars } from './ast';
import {
  fAbs, fAdd, fDiv, fMul, fNeg, fSub, frac, fracToLatex, fracToString, isNeg, isOne, isZero,
  toNumber, ZERO, type Frac,
} from './frac';
import { coefOf, constantOf, polyDegree, polySub, toPoly } from './poly';
import { nodeToString } from './printer';
import type { Solution, Step, StepVisual } from './types';
import { AlgebraError } from './types';

interface LinearEq {
  a: Frac; // coeficiente de x
  b: Frac; // coeficiente de y
  c: Frac; // término independiente (lado derecho)
}

function toLinear(rel: Relation, vx: string, vy: string): LinearEq {
  if (rel.op !== '=') {
    throw new AlgebraError('Un sistema se arma con ecuaciones (=), no con inecuaciones.');
  }
  const diff = polySub(toPoly(rel.left), toPoly(rel.right));
  if (polyDegree(diff) > 1) {
    throw new AlgebraError('Por ahora Álgebra Lab resuelve sistemas lineales (sin x², xy ni y²).');
  }
  return {
    a: coefOf(diff, vx),
    b: coefOf(diff, vy),
    c: fNeg(constantOf(diff)),
  };
}

function eqText(e: LinearEq, vx: string, vy: string): string {
  const parts: string[] = [];
  if (!isZero(e.a)) parts.push(coefTerm(e.a, vx, true));
  if (!isZero(e.b)) parts.push(coefTerm(e.b, vy, parts.length === 0));
  if (parts.length === 0) parts.push('0');
  return `${parts.join(' ')} = ${fracToString(e.c)}`;
}

function coefTerm(c: Frac, v: string, first: boolean): string {
  const abs = fAbs(c);
  const body = isOne(abs) ? v : abs.d === 1 ? `${abs.n}${v}` : `(${abs.n}/${abs.d})${v}`;
  if (first) return isNeg(c) ? `-${body}` : body;
  return isNeg(c) ? `- ${body}` : `+ ${body}`;
}

function eqLatex(e: LinearEq, vx: string, vy: string): string {
  return eqText(e, vx, vy).replace(/\((\d+)\/(\d+)\)/g, '\\frac{$1}{$2}');
}

const scale = (e: LinearEq, k: Frac): LinearEq => ({
  a: fMul(e.a, k),
  b: fMul(e.b, k),
  c: fMul(e.c, k),
});

/** Datos para graficar: y = m x + n. Devuelve null si la recta es vertical. */
function toLine(e: LinearEq): { m: number; b: number } | null {
  if (isZero(e.b)) return null;
  return { m: toNumber(fDiv(fNeg(e.a), e.b)), b: toNumber(fDiv(e.c, e.b)) };
}

export function solveSystem(rel1: Relation, rel2: Relation): Solution {
  const varsSet = new Set<string>([
    ...collectVars(rel1.left), ...collectVars(rel1.right),
    ...collectVars(rel2.left), ...collectVars(rel2.right),
  ]);
  const vars = [...varsSet].sort();
  if (vars.length !== 2) {
    throw new AlgebraError(
      `Un sistema 2×2 necesita exactamente dos incógnitas, y acá hay ${vars.length} (${vars.join(', ') || 'ninguna'}).`,
      'Por ejemplo: x + y = 10 y x - y = 2.',
    );
  }
  const [vx, vy] = vars as [string, string];

  const e1 = toLinear(rel1, vx, vy);
  const e2 = toLinear(rel2, vx, vy);

  const steps: Step[] = [];
  let n = 1;

  const l1 = toLine(e1);
  const l2 = toLine(e2);
  const linesVisual = (point?: { x: number; y: number }, caption = ''): StepVisual | undefined => {
    if (!l1 || !l2) return undefined;
    return {
      type: 'lines',
      lines: [
        { label: `(1) ${eqText(e1, vx, vy)}`, m: l1.m, b: l1.b },
        { label: `(2) ${eqText(e2, vx, vy)}`, m: l2.m, b: l2.b },
      ],
      point,
      caption,
    };
  };

  steps.push({
    n: n++,
    title: 'Qué dice el sistema',
    rule: 'Interpretación',
    text: `(1) ${eqText(e1, vx, vy)}\n(2) ${eqText(e2, vx, vy)}`,
    latex: `\\begin{cases} ${eqLatex(e1, vx, vy)} \\\\ ${eqLatex(e2, vx, vy)} \\end{cases}`,
    explain:
      `Tenemos dos condiciones al mismo tiempo. Buscamos el par de números (${vx}, ${vy}) que cumpla LAS DOS a la vez. ` +
      'No alcanza con que funcione en una sola.',
    why:
      `Cada ecuación con dos incógnitas, sola, tiene infinitas soluciones: es una recta entera de puntos. ` +
      `Al pedir que se cumplan las dos, nos quedamos solo con los puntos que están en las dos rectas al mismo tiempo. ` +
      `Por eso la solución de un sistema es, geométricamente, el punto donde las rectas se cruzan.`,
    hint: 'Fijate si alguna incógnita tiene coeficientes que se cancelen fácil al sumar las ecuaciones.',
    visual: linesVisual(undefined, 'Cada ecuación es una recta. Buscamos el punto donde se cruzan.'),
  });

  // Determinante: si es cero, las rectas son paralelas o son la misma.
  const det = fSub(fMul(e1.a, e2.b), fMul(e2.a, e1.b));

  if (isZero(det)) {
    const proportional =
      isZero(fSub(fMul(e1.a, e2.c), fMul(e2.a, e1.c))) && isZero(fSub(fMul(e1.b, e2.c), fMul(e2.b, e1.c)));
    steps.push({
      n: n++,
      title: proportional ? 'Las dos ecuaciones son la misma recta' : 'Las rectas son paralelas',
      rule: proportional ? 'Sistema compatible indeterminado' : 'Sistema incompatible',
      text: proportional ? 'Infinitas soluciones' : 'Sin solución',
      latex: proportional ? '\\text{infinitas soluciones}' : '\\varnothing',
      explain: proportional
        ? 'Si multiplicás una ecuación por un número obtenés exactamente la otra: en realidad es una sola condición escrita dos veces.'
        : 'Las dos rectas tienen la misma pendiente pero distinta altura: nunca se cruzan, así que no hay ningún par que cumpla las dos condiciones.',
      why: proportional
        ? 'Dos rectas superpuestas comparten todos sus puntos. Cualquier punto de la recta resuelve el sistema.'
        : 'Dos rectas paralelas distintas no tienen ningún punto en común. Por eso el sistema no tiene solución.',
      hint: 'Compará las pendientes: si son iguales, las rectas no se cruzan (o son la misma).',
      visual: linesVisual(undefined, proportional ? 'Las dos rectas están una encima de la otra.' : 'Rectas paralelas: nunca se tocan.'),
    });
    return {
      input: `${nodeToString(rel1.left)} = ${nodeToString(rel1.right)} ; ${nodeToString(rel2.left)} = ${nodeToString(rel2.right)}`,
      inputLatex: `\\begin{cases} ${eqLatex(e1, vx, vy)} \\\\ ${eqLatex(e2, vx, vy)} \\end{cases}`,
      steps,
      kind: proportional ? 'infinite' : 'none',
      result: proportional ? 'Infinitas soluciones' : 'Sin solución',
      resultLatex: proportional ? '\\text{infinitas soluciones}' : '\\varnothing',
      interpretation: proportional
        ? 'Todos los puntos de la recta cumplen las dos ecuaciones.'
        : 'No existe ningún punto que esté en las dos rectas.',
    };
  }

  // --- Reducción: eliminamos vy ---------------------------------------------
  // Multiplicamos (1) por b2 y (2) por -b1 para que los términos en y se cancelen.
  const k1 = e2.b;
  const k2 = fNeg(e1.b);
  const s1 = scale(e1, k1);
  const s2 = scale(e2, k2);

  const usedScaling = !isOne(fAbs(k1)) || !isOne(fAbs(k2));

  if (!isZero(e1.b) && !isZero(e2.b)) {
    if (usedScaling) {
      steps.push({
        n: n++,
        title: `Igualamos los coeficientes de ${vy}`,
        rule: 'Multiplicar una ecuación entera por un número no cambia sus soluciones',
        operation: `(1) × ${fracToString(k1)}   y   (2) × ${fracToString(k2)}`,
        operationLatex: `(1)\\times ${fracToLatex(k1)} \\quad (2)\\times ${fracToLatex(k2)}`,
        text: `(1) ${eqText(s1, vx, vy)}\n(2) ${eqText(s2, vx, vy)}`,
        latex: `\\begin{cases} ${eqLatex(s1, vx, vy)} \\\\ ${eqLatex(s2, vx, vy)} \\end{cases}`,
        explain: `Multiplicamos cada ecuación completa por un número elegido a propósito, para que los términos en ${vy} queden opuestos (${fracToString(s1.b)} y ${fracToString(s2.b)}) y se cancelen al sumar.`,
        why:
          'Multiplicar una ecuación por un número (distinto de cero) es hacer la misma operación en los dos lados, ' +
          'así que la ecuación resultante tiene exactamente las mismas soluciones que la original. ' +
          'Cambia de aspecto, pero no de significado: sigue describiendo la misma recta.',
        hint: `Buscá dos multiplicadores que hagan que los coeficientes de ${vy} sean opuestos.`,
      });
    }

    const sum: LinearEq = { a: fAdd(s1.a, s2.a), b: fAdd(s1.b, s2.b), c: fAdd(s1.c, s2.c) };
    steps.push({
      n: n++,
      title: `Sumamos las dos ecuaciones para eliminar ${vy}`,
      rule: 'Método de reducción (eliminación)',
      operation: `(${eqText(s1, vx, vy)})  +  (${eqText(s2, vx, vy)})`,
      operationLatex: `${eqLatex(s1, vx, vy)} \\;+\\; ${eqLatex(s2, vx, vy)}`,
      text: eqText(sum, vx, vy),
      latex: eqLatex(sum, vx, vy),
      explain: `Los términos en ${vy} eran opuestos, así que se cancelan y queda una ecuación con una sola incógnita: ${eqText(sum, vx, vy)}.`,
      why:
        'Si dos igualdades son verdaderas, sumar el lado izquierdo de una con el izquierdo de la otra, ' +
        'y lo mismo con los derechos, produce otra igualdad verdadera. ' +
        'Es el mismo principio de siempre: estamos sumando la misma cantidad en ambos lados, solo que escrita de dos formas distintas.',
      hint: 'Sumá columna por columna: los x con los x, los y con los y, y los números con los números.',
    });
  }

  // Resolvemos con la regla de Cramer (equivalente a terminar la reducción).
  const xVal = fDiv(fSub(fMul(e1.c, e2.b), fMul(e2.c, e1.b)), det);
  const yVal = fDiv(fSub(fMul(e1.a, e2.c), fMul(e2.a, e1.c)), det);

  steps.push({
    n: n++,
    title: `Despejamos ${vx}`,
    rule: 'Ecuación de primer grado',
    text: `${vx} = ${fracToString(xVal)}`,
    latex: `${vx} = ${fracToLatex(xVal)}`,
    explain: `Nos quedó una ecuación de primer grado con una sola incógnita. La despejamos igual que siempre: ${vx} = ${fracToString(xVal)}.`,
    why: `Al eliminar ${vy}, el sistema se transformó en un problema que ya sabemos resolver. Esa es la estrategia de fondo: reducir lo nuevo a lo conocido.`,
    hint: 'Dividí ambos lados por el coeficiente que quedó.',
  });

  steps.push({
    n: n++,
    title: `Reemplazamos para encontrar ${vy}`,
    rule: 'Sustitución',
    operation: `${eqText(e1, vx, vy)}  con  ${vx} = ${fracToString(xVal)}`,
    operationLatex: `${eqLatex(e1, vx, vy)} \\quad \\text{con } ${vx} = ${fracToLatex(xVal)}`,
    text: `${vy} = ${fracToString(yVal)}`,
    latex: `${vy} = ${fracToLatex(yVal)}`,
    explain: `Ya sabemos cuánto vale ${vx}. Lo metemos en cualquiera de las dos ecuaciones originales y despejamos ${vy}.`,
    why:
      `Podés usar la ecuación (1) o la (2): las dos tienen que dar el mismo ${vy}, porque la solución cumple ambas. ` +
      'De hecho, usar la otra ecuación es una excelente forma de comprobar el resultado.',
    hint: 'Elegí la ecuación que tenga los números más cómodos.',
  });

  const point = { x: toNumber(xVal), y: toNumber(yVal) };
  steps.push({
    n: n++,
    title: 'Solución del sistema',
    rule: 'Resultado',
    text: `${vx} = ${fracToString(xVal)},  ${vy} = ${fracToString(yVal)}`,
    latex: `${vx} = ${fracToLatex(xVal)}, \\quad ${vy} = ${fracToLatex(yVal)}`,
    explain: `El par (${fracToString(xVal)}, ${fracToString(yVal)}) cumple las dos ecuaciones al mismo tiempo.`,
    why:
      `Geométricamente, ese par son las coordenadas del punto donde se cruzan las dos rectas. ` +
      `Está en la primera recta porque cumple la ecuación (1), y está en la segunda porque cumple la (2). ` +
      `Es el único punto que pertenece a las dos.`,
    hint: 'Comprobá reemplazando en las DOS ecuaciones originales, no en una sola.',
    visual: linesVisual(point, `Las rectas se cruzan en (${fracToString(xVal)}, ${fracToString(yVal)}). Ahí está la solución.`),
  });

  const checkLine = (e: LinearEq, label: string) => {
    const lhs = fAdd(fMul(e.a, xVal), fMul(e.b, yVal));
    return {
      text: `${label}: ${fracToString(lhs)} = ${fracToString(e.c)} ${isZero(fSub(lhs, e.c)) ? '✓' : '✗'}`,
      latex: `${label}:\\; ${fracToLatex(lhs)} = ${fracToLatex(e.c)} \\quad ${isZero(fSub(lhs, e.c)) ? '\\checkmark' : '\\times'}`,
    };
  };

  return {
    input: `${eqText(e1, vx, vy)} ; ${eqText(e2, vx, vy)}`,
    inputLatex: `\\begin{cases} ${eqLatex(e1, vx, vy)} \\\\ ${eqLatex(e2, vx, vy)} \\end{cases}`,
    steps,
    kind: 'system',
    result: `${vx} = ${fracToString(xVal)}, ${vy} = ${fracToString(yVal)}`,
    resultLatex: `${vx} = ${fracToLatex(xVal)},\\; ${vy} = ${fracToLatex(yVal)}`,
    interpretation: `La solución del sistema es el punto donde ambas ecuaciones se cumplen simultáneamente: (${fracToString(xVal)}, ${fracToString(yVal)}).`,
    check: [
      { text: `Reemplazamos ${vx} = ${fracToString(xVal)} y ${vy} = ${fracToString(yVal)} en las dos ecuaciones:`, latex: '' },
      checkLine(e1, '(1)'),
      checkLine(e2, '(2)'),
    ],
    numericValue: point.x,
  };
}

/** Helper para la UI: convierte "x + y = 10" en datos de recta. */
export function relationToLine(rel: Relation): { m: number; b: number; vertical?: number } | null {
  const vars = [...new Set([...collectVars(rel.left), ...collectVars(rel.right)])].sort();
  if (vars.length === 0 || vars.length > 2) return null;
  const vx = vars[0]!;
  const vy = vars[1] ?? 'y';
  const diff = polySub(toPoly(rel.left), toPoly(rel.right));
  const a = coefOf(diff, vx);
  const b = vars.length === 2 ? coefOf(diff, vy) : ZERO;
  const c = fNeg(constantOf(diff));
  if (isZero(b)) {
    if (isZero(a)) return null;
    return { m: 0, b: 0, vertical: toNumber(fDiv(c, a)) };
  }
  return { m: toNumber(fDiv(fNeg(a), b)), b: toNumber(fDiv(c, b)) };
}

export const __test = { toLinear, frac, ZERO };
