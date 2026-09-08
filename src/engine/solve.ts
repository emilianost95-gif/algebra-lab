/**
 * Solucionador paso a paso de ecuaciones e inecuaciones de primer grado.
 *
 * La idea central que la app quiere transmitir es una sola:
 *
 *     Una ecuación es una balanza. Lo que le hago a un lado, se lo hago al otro.
 *
 * Por eso cada paso muestra explícitamente la operación aplicada a AMBOS lados
 * (`3x + 5 - 5 = 20 - 5`) antes de mostrar el resultado (`3x = 15`). Ese renglón
 * intermedio es el que suele faltar en los cuadernos, y es exactamente donde se
 * origina el error de "paso el 5 al otro lado cambiado de signo" sin entender por qué.
 */

import type { Node, Relation, RelOp } from './ast';
import { collectVars, num } from './ast';
import {
  fAbs, fAdd, fDiv, fSub, fCmp, frac, fracToLatex, fracToString, isNeg, isOne, isZero,
  toNumber, ONE, ZERO, type Frac,
} from './frac';
import { coefOf, constantOf, evalPoly, polyDegree, polyToLatex, polyToString, toPoly, type Poly } from './poly';
import { flipOp, nodeToLatex, nodeToString, REL_LATEX, REL_TEXT } from './printer';
import { expandToTerms, expandedLatex, expandedText, hasDistributiveWork, describeDistribution } from './expand';
import { buildGroups, flattenToMonomials } from './simplify';
import type { CheckLine, Solution, Step, StepChoice, StepVisual } from './types';
import { AlgebraError } from './types';

// ---------------------------------------------------------------------------
// Utilidades de presentación
// ---------------------------------------------------------------------------

/** "x", "3x", "-x", "(2/3)x" */
function termText(coef: Frac, v: string): string {
  if (isZero(coef)) return '0';
  if (isOne(coef)) return v;
  if (isOne(fAbs(coef))) return `-${v}`;
  return coef.d === 1 ? `${coef.n}${v}` : `(${coef.n}/${coef.d})${v}`;
}
function termLatex(coef: Frac, v: string): string {
  if (isZero(coef)) return '0';
  if (isOne(coef)) return v;
  if (isOne(fAbs(coef))) return `-${v}`;
  return coef.d === 1 ? `${coef.n}${v}` : `${fracToLatex(coef)}${v}`;
}

/** Lado de la ecuación como `ax + b`. */
function sideText(a: Frac, b: Frac, v: string): string {
  if (isZero(a)) return fracToString(b);
  const head = termText(a, v);
  if (isZero(b)) return head;
  return isNeg(b) ? `${head} - ${fracToString(fAbs(b))}` : `${head} + ${fracToString(b)}`;
}
function sideLatex(a: Frac, b: Frac, v: string): string {
  if (isZero(a)) return fracToLatex(b);
  const head = termLatex(a, v);
  if (isZero(b)) return head;
  return isNeg(b) ? `${head} - ${fracToLatex(fAbs(b))}` : `${head} + ${fracToLatex(b)}`;
}

const relText = (l: string, op: RelOp, r: string) => `${l} ${REL_TEXT[op]} ${r}`;
const relLatex = (l: string, op: RelOp, r: string) => `${l} ${REL_LATEX[op]} ${r}`;

/** "restamos 5" / "sumamos 5" según el signo. */
function opWording(amount: Frac): { verb: string; symbol: string; abs: string } {
  const negative = isNeg(amount);
  const abs = fracToString(fAbs(amount));
  return {
    verb: negative ? 'sumamos' : 'restamos',
    symbol: negative ? '+' : '-',
    abs,
  };
}

function balanceVisual(a: Frac, b: Frac, c: Frac, d: Frac, caption: string): StepVisual | undefined {
  const vals = [a, b, c, d];
  if (vals.some((f) => f.d !== 1 || Math.abs(f.n) > 24)) return undefined;
  return {
    type: 'balance',
    left: { xCount: a.n, units: b.n },
    right: { xCount: c.n, units: d.n },
    caption,
  };
}

// ---------------------------------------------------------------------------
// Preguntas para el modo "Inténtalo tú"
// ---------------------------------------------------------------------------

function shuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function constantQuestion(b: Frac, v: string, seed: number) {
  const abs = fracToString(fAbs(b));
  const isPlus = !isNeg(b);
  const right: StepChoice = {
    id: 'ok',
    label: isPlus ? `Restar ${abs} en ambos lados` : `Sumar ${abs} en ambos lados`,
    correct: true,
    feedback: isPlus
      ? `Exacto. El +${abs} está sumando, así que la operación que lo cancela es restar ${abs}. Y para no romper el equilibrio, hay que restarlo también del otro lado.`
      : `Exacto. El -${abs} está restando, así que lo cancelamos sumando ${abs}, en los dos lados.`,
  };
  const choices: StepChoice[] = [
    right,
    {
      id: 'same',
      label: isPlus ? `Sumar ${abs} en ambos lados` : `Restar ${abs} en ambos lados`,
      correct: false,
      feedback: isPlus
        ? `Ojo: si sumás ${abs} te queda ${termText(ONE, v)}… + ${fracToString(fAbs(b))} + ${abs}. En vez de eliminar el término, lo agrandás. Para cancelar una suma necesitás una resta.`
        : `Si restás ${abs} te alejás más: el -${abs} se hace más grande todavía. Para cancelar una resta necesitás una suma.`,
    },
    {
      id: 'onlyone',
      label: isPlus ? `Restar ${abs} solo del lado izquierdo` : `Sumar ${abs} solo del lado izquierdo`,
      correct: false,
      feedback:
        'La operación en sí está bien, pero hacerla de un solo lado rompe la igualdad. Es como sacarle peso a un solo platillo de la balanza: deja de estar equilibrada y la ecuación ya no es la misma.',
    },
    {
      id: 'divide',
      label: `Dividir ambos lados por ${abs}`,
      correct: false,
      feedback: `Dividir es la operación que cancela una multiplicación. El ${abs} no está multiplicando, está sumando o restando, así que dividir no lo elimina.`,
    },
  ];
  return {
    prompt: `Tenemos ${v} acompañada de un término independiente. ¿Qué conviene hacer ahora?`,
    choices: shuffle(choices, seed),
  };
}

function divideQuestion(a: Frac, v: string, seed: number) {
  const abs = fracToString(fAbs(a));
  const choices: StepChoice[] = [
    {
      id: 'ok',
      label: `Dividir ambos lados por ${fracToString(a)}`,
      correct: true,
      feedback: `Correcto. ${termText(a, v)} significa "${abs} por ${v}". Lo contrario de multiplicar por ${fracToString(a)} es dividir por ${fracToString(a)}, y así ${v} queda sola.`,
    },
    {
      id: 'sub',
      label: `Restar ${abs} en ambos lados`,
      correct: false,
      feedback: `Cuidado con este: ${termText(a, v)} NO es "${abs} más ${v}", es "${abs} por ${v}". Si restás ${abs} te queda ${termText(a, v)} - ${abs}, que no simplifica nada. La resta solo cancela sumas.`,
    },
    {
      id: 'mul',
      label: `Multiplicar ambos lados por ${fracToString(a)}`,
      correct: false,
      feedback: `Eso empeora la situación: ${v} quedaría multiplicada por ${abs}·${abs}. Para deshacer una multiplicación hay que dividir.`,
    },
    {
      id: 'onlyone',
      label: `Dividir solo el lado izquierdo por ${fracToString(a)}`,
      correct: false,
      feedback:
        'La operación es la correcta, pero aplicada de un solo lado. Si dividís un platillo de la balanza y el otro no, se desequilibra y el resultado sale mal.',
    },
  ];
  return {
    prompt: `Ahora ${v} está multiplicada por ${fracToString(a)}. ¿Cómo la dejamos sola?`,
    choices: shuffle(choices, seed),
  };
}

// ---------------------------------------------------------------------------
// Solucionador principal
// ---------------------------------------------------------------------------

export function solveRelation(rel: Relation): Solution {
  const varsSet = new Set<string>([...collectVars(rel.left), ...collectVars(rel.right)]);
  const vars = [...varsSet];

  if (vars.length > 1) {
    throw new AlgebraError(
      `Esta ecuación tiene más de una incógnita (${vars.join(', ')}).`,
      'Para dos incógnitas necesitás dos ecuaciones: usá la sección "Sistemas de ecuaciones".',
    );
  }

  let L = toPoly(rel.left);
  let R = toPoly(rel.right);

  if (vars.length === 0) {
    return numericStatement(rel, L, R);
  }

  const v = vars[0]!;
  const degree = Math.max(polyDegree(L), polyDegree(R));
  if (degree > 1) {
    throw new AlgebraError(
      `Esta ecuación es de grado ${degree}, no de primer grado.`,
      'Probá la sección "Factorización": las ecuaciones de segundo grado se resuelven factorizando el trinomio.',
    );
  }

  const steps: Step[] = [];
  let n = 1;
  let op: RelOp = rel.op;
  const isEq = op === '=';
  const seed = Math.abs(nodeToString(rel.left).length * 31 + nodeToString(rel.right).length * 17) + 7;

  // --- Paso 1: leer el enunciado -------------------------------------------
  {
    const a0 = coefOf(L, v), b0 = constantOf(L), c0 = coefOf(R, v), d0 = constantOf(R);
    steps.push({
      n: n++,
      title: isEq ? 'Leemos la ecuación' : 'Leemos la inecuación',
      rule: 'Interpretación del enunciado',
      text: `${nodeToString(rel.left)} ${REL_TEXT[op]} ${nodeToString(rel.right)}`,
      latex: `${nodeToLatex(rel.left)} ${REL_LATEX[op]} ${nodeToLatex(rel.right)}`,
      explain: describeStatement(rel, v),
      why: isEq
        ? `El signo "=" no dice "acá va el resultado". Dice que los dos lados valen exactamente lo mismo. ` +
          `${v} es un número concreto que todavía no conocemos, y nuestro trabajo es descubrir cuál es. ` +
          `Resolver la ecuación significa ir transformándola en otra más simple que tenga la misma solución, hasta llegar a "${v} = algo".`
        : `El signo "${REL_TEXT[op]}" no busca un único número: busca **todos** los números que cumplen la condición. ` +
          `Por eso la respuesta de una inecuación no es un punto, es un tramo entero de la recta numérica.`,
      hint: `Identificá primero: ¿dónde está la ${v}? ¿Qué la acompaña? ¿Está multiplicada, sumada, o las dos cosas?`,
      visual: isEq
        ? balanceVisual(a0, b0, c0, d0, 'Los dos platillos pesan lo mismo. Ese es el significado del signo =.')
        : undefined,
    });
  }

  // --- Paso 2: distributiva -------------------------------------------------
  if (hasDistributiveWork(rel.left) || hasDistributiveWork(rel.right)) {
    const apps = [
      ...(hasDistributiveWork(rel.left) ? describeDistribution(rel.left) : []),
      ...(hasDistributiveWork(rel.right) ? describeDistribution(rel.right) : []),
    ];
    const lOp = hasDistributiveWork(rel.left) ? expandedText(rel.left) : nodeToString(rel.left);
    const rOp = hasDistributiveWork(rel.right) ? expandedText(rel.right) : nodeToString(rel.right);
    const lOpL = hasDistributiveWork(rel.left) ? expandedLatex(rel.left) : nodeToLatex(rel.left);
    const rOpL = hasDistributiveWork(rel.right) ? expandedLatex(rel.right) : nodeToLatex(rel.right);

    steps.push({
      n: n++,
      title: 'Sacamos los paréntesis',
      rule: 'Propiedad distributiva: a(b + c) = ab + ac',
      operation: relText(lOp, op, rOp),
      operationLatex: relLatex(lOpL, op, rOpL),
      text: relText(polyToString(L), op, polyToString(R)),
      latex: relLatex(polyToLatex(L), op, polyToLatex(R)),
      explain: `Lo de afuera del paréntesis multiplica a cada término de adentro: ${apps.join(', ')}.`,
      why:
        'Un paréntesis dice "esto es un solo bloque". Mientras esté ahí no podemos mover los términos de adentro por separado. ' +
        'La distributiva es la forma legal de romper ese bloque sin cambiar el valor.',
      hint: 'No te olvides de ningún término de adentro del paréntesis. Ese es el error más frecuente de todos.',
    });
  }

  // --- Paso 3: reducir cada lado -------------------------------------------
  {
    const lFlat = flattenToMonomials(rel.left);
    const rFlat = flattenToMonomials(rel.right);
    const lGroups = buildGroups(lFlat);
    const rGroups = buildGroups(rFlat);
    const needs = lGroups.some((g) => g.terms.length > 1) || rGroups.some((g) => g.terms.length > 1);
    if (needs) {
      const groups = [...lGroups, ...rGroups].filter((g) => g.terms.length > 1);
      steps.push({
        n: n++,
        title: 'Reducimos términos semejantes en cada lado',
        rule: 'Solo se suman términos con la misma parte literal',
        text: relText(polyToString(L), op, polyToString(R)),
        latex: relLatex(polyToLatex(L), op, polyToLatex(R)),
        explain:
          'Antes de mover cosas de un lado al otro, conviene dejar cada lado lo más corto posible: ' +
          groups.map((g) => `${g.terms.join(' y ')} dan ${g.sum}`).join('; ') + '.',
        why:
          'Este paso no toca el equilibrio de la balanza: no sacamos ni agregamos nada, solo contamos mejor lo que ya había de cada lado. ' +
          'Es como juntar las monedas sueltas antes de pesarlas.',
        hint: 'Sumá por separado los términos con letra y los números sueltos, en cada lado.',
        visual: { type: 'grouping', groups, caption: 'Lo que se junta de cada lado, antes de mover nada.' },
      });
    }
  }

  let a = coefOf(L, v), b = constantOf(L), c = coefOf(R, v), d = constantOf(R);

  // --- Paso 4 (opcional): dar vuelta si la incógnita está solo a la derecha --
  if (isZero(a) && !isZero(c)) {
    [a, b, c, d] = [c, d, a, b];
    op = op === '=' ? op : flipOp(op);
    steps.push({
      n: n++,
      title: 'Damos vuelta los dos lados',
      rule: isEq ? 'Propiedad simétrica: si a = b, entonces b = a' : 'Al dar vuelta una desigualdad, se invierte el sentido',
      text: relText(sideText(a, b, v), op, sideText(c, d, v)),
      latex: relLatex(sideLatex(a, b, v), op, sideLatex(c, d, v)),
      explain: `La ${v} estaba del lado derecho. Damos vuelta la ${isEq ? 'igualdad' : 'desigualdad'} para trabajar como estamos acostumbrados, con la incógnita a la izquierda.`,
      why: isEq
        ? 'Si dos cosas son iguales, da lo mismo cuál escribas primero. "5 = x" y "x = 5" dicen exactamente lo mismo.'
        : 'Con una desigualdad hay que tener cuidado: "3 < x" y "x > 3" dicen lo mismo, pero el signo se da vuelta. La punta del signo siempre apunta al lado chico.',
      hint: 'Es solo un cambio de orden, no una operación nueva.',
    });
    L = [...(isZero(a) ? [] : [{ coef: a, vars: { [v]: 1 } }]), ...(isZero(b) ? [] : [{ coef: b, vars: {} }])];
    R = [...(isZero(c) ? [] : [{ coef: c, vars: { [v]: 1 } }]), ...(isZero(d) ? [] : [{ coef: d, vars: {} }])];
  }

  // --- Paso 5: juntar las incógnitas de un lado ----------------------------
  if (!isZero(c)) {
    const w = opWording(c);
    const newA = fSub(a, c);
    steps.push({
      n: n++,
      title: `Juntamos las ${v} de un solo lado`,
      rule: isEq ? 'Propiedad uniforme: si a = b, entonces a - k = b - k' : 'Sumar o restar lo mismo en ambos lados no cambia el sentido de la desigualdad',
      operation: relText(
        `${sideText(a, b, v)} ${w.symbol} ${termText(fAbs(c), v)}`,
        op,
        `${sideText(c, d, v)} ${w.symbol} ${termText(fAbs(c), v)}`,
      ),
      operationLatex: relLatex(
        `${sideLatex(a, b, v)} ${w.symbol} ${termLatex(fAbs(c), v)}`,
        op,
        `${sideLatex(c, d, v)} ${w.symbol} ${termLatex(fAbs(c), v)}`,
      ),
      text: relText(sideText(newA, b, v), op, fracToString(d)),
      latex: relLatex(sideLatex(newA, b, v), op, fracToLatex(d)),
      explain: `Hay ${v} en los dos lados. Para juntarlas, ${w.verb} ${termText(fAbs(c), v)} en ambos lados: del lado derecho desaparece, y del izquierdo ${termText(a, v)} pasa a ser ${termText(newA, v)}.`,
      why:
        'Acá está el corazón de todo: podemos hacer cualquier operación mientras la hagamos en los DOS lados. ' +
        'Si a una balanza equilibrada le sacás el mismo peso de los dos platillos, sigue equilibrada. ' +
        `Eso es lo que la gente resume como "paso el ${termText(fAbs(c), v)} al otro lado cambiado de signo": no es magia, es esta resta.`,
      hint: `Elegí el lado que tenga menos ${v} y eliminá ese término restándolo (o sumándolo) en ambos lados.`,
      question: {
        prompt: `Hay ${v} en los dos lados. ¿Qué hacemos?`,
        choices: shuffle(
          [
            {
              id: 'ok',
              label: `${w.verb === 'restamos' ? 'Restar' : 'Sumar'} ${termText(fAbs(c), v)} en ambos lados`,
              correct: true,
              feedback: `Bien. Así el término en ${v} del lado derecho se cancela y todas las ${v} quedan juntas.`,
            },
            {
              id: 'bad1',
              label: `Sumar ${fracToString(fAbs(c))} (sin la ${v}) en ambos lados`,
              correct: false,
              feedback: `${termText(fAbs(c), v)} y ${fracToString(fAbs(c))} no son la misma cantidad. Para cancelar un término con ${v} necesitás otro término con ${v}.`,
            },
            {
              id: 'bad2',
              label: `Dividir ambos lados por ${termText(fAbs(c), v)}`,
              correct: false,
              feedback: `Dividir por algo que contiene la incógnita es peligroso: no sabemos todavía si ${v} vale cero, y no se puede dividir por cero.`,
            },
            {
              id: 'bad3',
              label: `Mover ${termText(fAbs(c), v)} al otro lado sin tocar nada más`,
              correct: false,
              feedback:
                '"Mover" no es una operación matemática. Lo que realmente ocurre es una suma o una resta aplicada a los dos lados; si no la escribís, tarde o temprano se te escapa un signo.',
            },
          ],
          seed + 3,
        ),
      },
      visual: isEq ? balanceVisual(a, b, c, d, `Sacamos ${termText(fAbs(c), v)} de los dos platillos a la vez.`) : undefined,
    });
    a = newA;
    c = ZERO;
  }

  // --- Paso 6: mover el término independiente -------------------------------
  if (!isZero(b)) {
    const w = opWording(b);
    const newD = fSub(d, b);
    steps.push({
      n: n++,
      title: `Dejamos sola a la ${v}: eliminamos el número que la acompaña`,
      rule: isEq ? 'Propiedad uniforme de la igualdad' : 'Propiedad uniforme de la desigualdad',
      operation: relText(
        `${sideText(a, b, v)} ${w.symbol} ${w.abs}`,
        op,
        `${fracToString(d)} ${w.symbol} ${w.abs}`,
      ),
      operationLatex: relLatex(
        `${sideLatex(a, b, v)} ${w.symbol} ${w.abs}`,
        op,
        `${fracToLatex(d)} ${w.symbol} ${w.abs}`,
      ),
      text: relText(termText(a, v), op, fracToString(newD)),
      latex: relLatex(termLatex(a, v), op, fracToLatex(newD)),
      explain: `El ${fracToString(b)} está ${isNeg(b) ? 'restando' : 'sumando'} del lado izquierdo. Para que desaparezca, ${w.verb} ${w.abs} — pero en los dos lados, para que la ${isEq ? 'igualdad' : 'desigualdad'} se mantenga.`,
      why:
        `Cada operación tiene su operación inversa: la suma se deshace con la resta, y la resta con la suma. ` +
        `Como el ${w.abs} está ${isNeg(b) ? 'restando' : 'sumando'}, lo cancelamos ${w.verb.slice(0, -3)}ándolo. ` +
        `Del lado izquierdo queda ${fracToString(b)} ${w.symbol} ${w.abs} = 0, y por eso el término se va. ` +
        `Del lado derecho, en cambio, sí cambia el número: ${fracToString(d)} ${w.symbol} ${w.abs} = ${fracToString(newD)}.`,
      hint: `¿Qué operación deshace un ${isNeg(b) ? 'menos' : 'más'} ${w.abs}?`,
      question: constantQuestion(b, v, seed + 11),
      visual: isEq ? balanceVisual(a, b, ZERO, d, `Quitamos ${w.abs} de los dos platillos.`) : undefined,
    });
    b = ZERO;
    d = newD;
  }

  // --- Casos degenerados: 0 = k ---------------------------------------------
  if (isZero(a)) {
    const trueStatement = evalRel(ZERO, d, op);
    steps.push({
      n: n++,
      title: 'Se fue la incógnita',
      rule: 'Identidad o contradicción',
      text: relText('0', op, fracToString(d)),
      latex: relLatex('0', op, fracToLatex(d)),
      explain: trueStatement
        ? `Nos quedó ${relText('0', op, fracToString(d))}, que es verdadero siempre, sin importar cuánto valga ${v}.`
        : `Nos quedó ${relText('0', op, fracToString(d))}, que es falso siempre: no hay ningún número que lo cumpla.`,
      why: trueStatement
        ? `Cuando la incógnita se cancela sola y queda una afirmación verdadera, significa que los dos lados de la ecuación eran en realidad la misma expresión escrita distinto. Cualquier valor de ${v} funciona.`
        : `Cuando la incógnita se cancela y queda una afirmación falsa, significa que la condición se contradice a sí misma. Por ejemplo "x + 1 = x + 2" pide que un número sea igual a sí mismo más uno, y eso no pasa nunca.`,
      hint: 'Si desaparece la incógnita, mirá si lo que queda es cierto o falso.',
    });
    return {
      input: `${nodeToString(rel.left)} ${REL_TEXT[rel.op]} ${nodeToString(rel.right)}`,
      inputLatex: `${nodeToLatex(rel.left)} ${REL_LATEX[rel.op]} ${nodeToLatex(rel.right)}`,
      steps,
      kind: trueStatement ? 'infinite' : 'none',
      result: trueStatement ? 'Infinitas soluciones' : 'Sin solución',
      resultLatex: trueStatement ? '\\text{infinitas soluciones}' : '\\varnothing',
      interpretation: trueStatement
        ? `Cualquier número que le pongas a ${v} hace verdadera la igualdad. Se llama "identidad".`
        : `No existe ningún valor de ${v} que cumpla la condición. El conjunto solución es vacío.`,
    };
  }

  // --- Paso 7: dividir por el coeficiente -----------------------------------
  const flips = !isEq && isNeg(a);
  const solution = fDiv(d, a);
  if (!isOne(a)) {
    const newOp = flips ? flipOp(op) : op;
    steps.push({
      n: n++,
      title: `Despejamos ${v}`,
      rule: isEq
        ? 'Propiedad uniforme: si a = b, entonces a ÷ k = b ÷ k (con k ≠ 0)'
        : flips
        ? '⚠ Al dividir por un número NEGATIVO, la desigualdad se da vuelta'
        : 'Dividir ambos lados por un número positivo no cambia el sentido',
      operation: relText(
        `${termText(a, v)} ÷ ${fracToString(a)}`,
        op,
        `${fracToString(d)} ÷ ${fracToString(a)}`,
      ),
      operationLatex: relLatex(
        `\\frac{${termLatex(a, v)}}{${fracToLatex(a)}}`,
        op,
        `\\frac{${fracToLatex(d)}}{${fracToLatex(a)}}`,
      ),
      text: relText(v, newOp, fracToString(solution)),
      latex: relLatex(v, newOp, fracToLatex(solution)),
      explain: flips
        ? `${termText(a, v)} significa "${fracToString(a)} por ${v}". Dividimos ambos lados por ${fracToString(a)}. Como ${fracToString(a)} es negativo, el signo "${REL_TEXT[op]}" se transforma en "${REL_TEXT[newOp]}".`
        : `${termText(a, v)} significa "${fracToString(a)} por ${v}". Lo contrario de multiplicar por ${fracToString(a)} es dividir por ${fracToString(a)}, y lo hacemos en los dos lados.`,
      why: flips
        ? `Multiplicar o dividir por un número negativo da vuelta el orden de la recta numérica. Mirá: 2 < 5, pero si multiplicás por -1 obtenés -2 y -5, y ahora -2 > -5. Por eso, y solo en este caso, el signo de la desigualdad se invierte. Con la igualdad esto no pasa nunca, porque "igual" no tiene orden.`
        : `${termText(a, v)} es una multiplicación, no una suma. Por eso no se cancela restando: se cancela dividiendo. ` +
          `Del lado izquierdo ${fracToString(a)} ÷ ${fracToString(a)} = 1, y 1 por ${v} es ${v}, que era lo que queríamos.`,
      hint: `${v} está multiplicada por ${fracToString(a)}. ¿Qué operación deshace una multiplicación?`,
      question: divideQuestion(a, v, seed + 23),
    });
    op = newOp;
  }

  const resultText = relText(v, op, fracToString(solution));

  steps.push({
    n: n++,
    title: isEq ? 'Solución' : 'Conjunto solución',
    rule: 'Resultado',
    text: resultText,
    latex: relLatex(v, op, fracToLatex(solution)),
    explain: isEq
      ? `La solución es ${v} = ${fracToString(solution)}${solution.d !== 1 ? ` (aproximadamente ${toNumber(solution).toFixed(3)})` : ''}. Es el único número que hace verdadera la igualdad original.`
      : `El conjunto solución es ${resultText}: todos los números ${REL_TEXT[op] === '<' || REL_TEXT[op] === '≤' ? 'menores' : 'mayores'} que ${fracToString(solution)}${op === '<=' || op === '>=' ? ', incluyendo el propio ' + fracToString(solution) : ''} cumplen la condición.`,
    why: isEq
      ? 'Cada paso que hicimos transformó la ecuación en otra distinta pero con la misma solución. Por eso el número que resolvió la última también resuelve la primera. Eso se llama "ecuaciones equivalentes".'
      : 'A diferencia de una ecuación, acá la respuesta no es un número sino un tramo entero de la recta. Todos los números de ese tramo cumplen la condición, y ninguno de afuera la cumple.',
    hint: 'Comprobá siempre: reemplazá el valor en la ecuación original y verificá que dé lo mismo de los dos lados.',
    visual: !isEq
      ? {
          type: 'numberline',
          from: Math.floor(toNumber(solution)) - 5,
          to: Math.ceil(toNumber(solution)) + 5,
          marks: [{ value: toNumber(solution), label: fracToString(solution), color: 'accent' }],
          caption: `Zona sombreada = valores de ${v} que cumplen ${resultText}.`,
        }
      : {
          type: 'numberline',
          from: Math.floor(toNumber(solution)) - 5,
          to: Math.ceil(toNumber(solution)) + 5,
          marks: [{ value: toNumber(solution), label: `${v} = ${fracToString(solution)}`, color: 'good' }],
          caption: 'La solución de una ecuación de primer grado es un único punto de la recta.',
        },
  });

  return {
    input: `${nodeToString(rel.left)} ${REL_TEXT[rel.op]} ${nodeToString(rel.right)}`,
    inputLatex: `${nodeToLatex(rel.left)} ${REL_LATEX[rel.op]} ${nodeToLatex(rel.right)}`,
    steps,
    kind: isEq ? 'unique' : 'interval',
    result: resultText,
    resultLatex: relLatex(v, op, fracToLatex(solution)),
    interpretation: isEq
      ? `Si reemplazás ${v} por ${fracToString(solution)} en la ecuación original, los dos lados dan el mismo número. Ningún otro valor lo logra.`
      : `Cualquier número del tramo ${resultText} cumple la condición original.`,
    check: isEq ? buildCheck(rel, v, solution) : undefined,
    numericValue: toNumber(solution),
  };
}

// ---------------------------------------------------------------------------
// Comprobación
// ---------------------------------------------------------------------------

function substitute(node: Node, v: string, value: Frac): Node {
  switch (node.kind) {
    case 'num':
      return node;
    case 'var':
      // Envolvemos el valor en un nodo de suma de un solo término: eso hace que la
      // impresora le ponga paréntesis y quede "3(5) + 5", como se escribe en el cuaderno,
      // en vez de "3·5 + 5". También evita el clásico error de leer -3² como -(3²).
      return node.name === v ? { kind: 'add', terms: [num(value)] } : node;
    case 'neg':
      return { kind: 'neg', arg: substitute(node.arg, v, value) };
    case 'pow':
      return { kind: 'pow', base: substitute(node.base, v, value), exp: node.exp };
    case 'div':
      return { kind: 'div', num: substitute(node.num, v, value), den: substitute(node.den, v, value) };
    case 'add':
      return { kind: 'add', terms: node.terms.map((t) => substitute(t, v, value)) };
    case 'mul':
      return { kind: 'mul', factors: node.factors.map((f) => substitute(f, v, value)) };
  }
}

export function buildCheck(rel: Relation, v: string, value: Frac): CheckLine[] {
  const lines: CheckLine[] = [];
  const subL = substitute(rel.left, v, value);
  const subR = substitute(rel.right, v, value);

  lines.push({
    text: `${nodeToString(subL)} ${REL_TEXT[rel.op]} ${nodeToString(subR)}`,
    latex: `${nodeToLatex(subL)} ${REL_LATEX[rel.op]} ${nodeToLatex(subR)}`,
    note: `Reemplazamos cada ${v} por ${fracToString(value)}.`,
  });

  // Renglón intermedio: resolvemos cada término por separado.
  const lTerms = expandToTerms(subL).map((t) => fracToString(evalPoly(toPoly(t), {})));
  const rTerms = expandToTerms(subR).map((t) => fracToString(evalPoly(toPoly(t), {})));
  const joinSigned = (parts: string[]) =>
    parts
      .map((p, i) => (i === 0 ? p : p.startsWith('-') ? ` - ${p.slice(1)}` : ` + ${p}`))
      .join('');
  if (lTerms.length > 1 || rTerms.length > 1) {
    lines.push({
      text: `${joinSigned(lTerms)} ${REL_TEXT[rel.op]} ${joinSigned(rTerms)}`,
      latex: `${joinSigned(lTerms)} ${REL_LATEX[rel.op]} ${joinSigned(rTerms)}`,
      note: 'Resolvemos las multiplicaciones.',
    });
  }

  const lv = evalPoly(toPoly(subL), {});
  const rv = evalPoly(toPoly(subR), {});
  const ok = fCmp(lv, rv) === 0;
  lines.push({
    text: `${fracToString(lv)} ${REL_TEXT[rel.op]} ${fracToString(rv)}  ${ok ? '✓' : '✗'}`,
    latex: `${fracToLatex(lv)} ${REL_LATEX[rel.op]} ${fracToLatex(rv)} \\quad ${ok ? '\\checkmark' : '\\times'}`,
    note: ok
      ? 'Los dos lados dan el mismo número: la solución es correcta.'
      : 'Los lados no coinciden: hay un error en algún paso.',
  });

  return lines;
}

function evalRel(l: Frac, r: Frac, op: RelOp): boolean {
  const c = fCmp(l, r);
  switch (op) {
    case '=': return c === 0;
    case '<': return c < 0;
    case '>': return c > 0;
    case '<=': return c <= 0;
    case '>=': return c >= 0;
  }
}

function numericStatement(rel: Relation, L: Poly, R: Poly): Solution {
  const lv = evalPoly(L, {});
  const rv = evalPoly(R, {});
  const ok = evalRel(lv, rv, rel.op);
  const text = `${fracToString(lv)} ${REL_TEXT[rel.op]} ${fracToString(rv)}`;
  return {
    input: `${nodeToString(rel.left)} ${REL_TEXT[rel.op]} ${nodeToString(rel.right)}`,
    inputLatex: `${nodeToLatex(rel.left)} ${REL_LATEX[rel.op]} ${nodeToLatex(rel.right)}`,
    steps: [
      {
        n: 1,
        title: 'Acá no hay incógnita',
        rule: 'Verificación numérica',
        text,
        latex: `${fracToLatex(lv)} ${REL_LATEX[rel.op]} ${fracToLatex(rv)}`,
        explain: `No hay ninguna letra que despejar: los dos lados son números. Solo hay que verificar si la afirmación es ${ok ? 'verdadera' : 'falsa'}.`,
        why: 'Una ecuación sin incógnita no se resuelve, se comprueba. O es verdadera o es falsa, y ahí termina.',
        hint: 'Calculá cada lado por separado y compará.',
      },
    ],
    kind: ok ? 'infinite' : 'none',
    result: ok ? 'Verdadero' : 'Falso',
    resultLatex: ok ? '\\text{verdadero}' : '\\text{falso}',
    interpretation: ok ? 'La afirmación es correcta.' : 'La afirmación es incorrecta.',
  };
}

function describeStatement(rel: Relation, v: string): string {
  const parts: string[] = [];
  const L = toPoly(rel.left);
  const a = coefOf(L, v);
  const b = constantOf(L);
  if (!isZero(a) && !isOne(a)) {
    parts.push(`${termText(a, v)} quiere decir "${fracToString(a)} multiplicado por ${v}" (el ${fracToString(a)} se llama coeficiente)`);
  }
  if (!isZero(b)) {
    parts.push(`el ${fracToString(fAbs(b))} es un término independiente: no tiene letra, es un número fijo`);
  }
  parts.push(`la letra ${v} es la incógnita: el número que estamos buscando`);
  return parts.join('; ') + '.';
}

/** Reexport para tests. */
export { evalRel as __evalRel, fAdd, frac, ONE };
