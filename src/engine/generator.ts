/**
 * Generador de ejercicios por tema y dificultad.
 *
 * Usa un generador pseudoaleatorio con semilla para que un mismo ejercicio se pueda
 * volver a mostrar tal cual (útil para revisar los errores después).
 *
 * Cada ejercicio se genera *hacia atrás*: primero se elige la solución (un número
 * lindo), y recién después se construye el enunciado. Así nunca sale una ecuación
 * cuya respuesta sea 17/23 en el nivel fácil.
 */

import { fracToString } from './frac';
import { parseExpression, parseRelation } from './parser';
import { polyToString, toPoly } from './poly';
import { solveRelation } from './solve';
import { solveSystem } from './systems';

export type Difficulty = 'facil' | 'intermedio' | 'dificil';

export type ExerciseKind =
  | 'equation' | 'inequality' | 'simplify' | 'expand' | 'factor'
  | 'system' | 'translate' | 'function' | 'word';

export interface Exercise {
  id: string;
  topicId: string;
  difficulty: Difficulty;
  kind: ExerciseKind;
  /** enunciado tal como se le muestra al estudiante */
  prompt: string;
  /** lo que se le pasa al motor */
  input: string;
  input2?: string;
  /** respuesta correcta en texto */
  answer: string;
  /** valor numérico, cuando aplica (para comparar respuestas escritas) */
  answerValue?: number;
  /** enunciado en palabras, para problemas aplicados */
  story?: string;
}

// --- RNG con semilla -------------------------------------------------------

export class Rng {
  private s: number;
  constructor(seed?: number) {
    this.s = (seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0 || 1;
  }
  next(): number {
    // xorshift32
    let x = this.s;
    x ^= x << 13; x >>>= 0;
    x ^= x >> 17;
    x ^= x << 5; x >>>= 0;
    this.s = x;
    return x / 4294967296;
  }
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  /** entero distinto de cero */
  nz(min: number, max: number): number {
    let v = 0;
    while (v === 0) v = this.int(min, max);
    return v;
  }
  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length)]!;
  }
  get seed(): number {
    return this.s;
  }
}

const sign = (n: number) => (n < 0 ? `- ${Math.abs(n)}` : `+ ${n}`);
const coefStr = (n: number, v = 'x') => (n === 1 ? v : n === -1 ? `-${v}` : `${n}${v}`);

const RANGES: Record<Difficulty, { small: [number, number]; big: [number, number] }> = {
  facil: { small: [1, 6], big: [1, 12] },
  intermedio: { small: [-8, 9], big: [-15, 20] },
  dificil: { small: [-12, 12], big: [-30, 40] },
};

// ---------------------------------------------------------------------------
// Generadores por tema
// ---------------------------------------------------------------------------

function genEquation(rng: Rng, d: Difficulty): Exercise {
  const r = RANGES[d];
  const x = rng.nz(r.small[0], r.small[1]);
  let input: string;

  if (d === 'facil') {
    const a = rng.int(2, 6);
    const b = rng.int(1, 12);
    input = `${coefStr(a)} + ${b} = ${a * x + b}`;
  } else if (d === 'intermedio') {
    const a = rng.nz(2, 8);
    const b = rng.nz(-10, 10);
    const c = rng.nz(1, a - 1 > 0 ? a - 1 : 1);
    input = `${coefStr(a)} ${sign(b)} = ${coefStr(c)} ${sign((a - c) * x + b)}`;
  } else {
    const k = rng.int(2, 5);
    const m = rng.nz(-6, 8);
    const c = rng.nz(-5, 6);
    const right = k * (x + m) - c * x;
    input = `${k}(x ${sign(m)}) ${sign(-c)}x = ${right}`;
  }

  const sol = solveRelation(parseRelation(input));
  return {
    id: `eq-${rng.seed}`,
    topicId: 'ecuaciones',
    difficulty: d,
    kind: 'equation',
    prompt: `Resolvé la ecuación:`,
    input,
    answer: sol.result,
    answerValue: sol.numericValue,
  };
}

function genInequality(rng: Rng, d: Difficulty): Exercise {
  const r = RANGES[d];
  const x = rng.nz(r.small[0], r.small[1]);
  const op = rng.pick(['<', '>', '<=', '>=']);
  const a = d === 'facil' ? rng.int(2, 5) : rng.nz(-6, 7);
  const b = rng.nz(-9, 12);
  const input = `${coefStr(a)} ${sign(b)} ${op} ${a * x + b}`;
  const sol = solveRelation(parseRelation(input));
  return {
    id: `ineq-${rng.seed}`,
    topicId: 'inecuaciones',
    difficulty: d,
    kind: 'inequality',
    prompt: 'Resolvé la inecuación y describí el conjunto solución:',
    input,
    answer: sol.result,
  };
}

function genSimplify(rng: Rng, d: Difficulty): Exercise {
  let input: string;
  if (d === 'facil') {
    input = `${coefStr(rng.int(2, 8))} + ${coefStr(rng.int(2, 8))} ${sign(rng.nz(-9, 9))} ${sign(rng.nz(-9, 9))}`;
  } else if (d === 'intermedio') {
    input = `${coefStr(rng.nz(-7, 8))} ${sign(rng.nz(-9, 9))} ${coefStr(rng.nz(-7, 8)).replace('x', 'x')} ${sign(rng.nz(-9, 9))} ${coefStr(rng.nz(-5, 6))}`;
  } else {
    input = `${rng.int(2, 4)}(x ${sign(rng.nz(-6, 6))}) ${sign(rng.nz(-5, 5))}x ${sign(rng.nz(-9, 9))} ${rng.int(2, 3)}(${rng.int(2, 4)}x ${sign(rng.nz(-4, 4))})`;
  }
  const result = polyToString(toPoly(parseExpression(input)));
  return {
    id: `simp-${rng.seed}`,
    topicId: 'reduccion',
    difficulty: d,
    kind: 'simplify',
    prompt: 'Reducí la expresión a su forma más simple:',
    input,
    answer: result,
  };
}

function genExpand(rng: Rng, d: Difficulty): Exercise {
  let input: string;
  if (d === 'facil') input = `${rng.int(2, 7)}(x ${sign(rng.nz(-8, 8))})`;
  else if (d === 'intermedio') input = `${rng.nz(-6, 7)}(${rng.int(2, 4)}x ${sign(rng.nz(-7, 7))})`;
  else input = `(x ${sign(rng.nz(-7, 7))})(x ${sign(rng.nz(-7, 7))})`;
  const result = polyToString(toPoly(parseExpression(input)));
  return {
    id: `exp-${rng.seed}`,
    topicId: d === 'dificil' ? 'productos-notables' : 'distributiva',
    difficulty: d,
    kind: 'expand',
    prompt: 'Aplicá la propiedad distributiva y reducí:',
    input,
    answer: result,
  };
}

function genFactor(rng: Rng, d: Difficulty): Exercise {
  let input: string;
  let answer: string;
  if (d === 'facil') {
    const k = rng.int(2, 6);
    const b = rng.nz(2, 9);
    input = `${k}x + ${k * b}`;
    answer = `${k}(x + ${b})`;
  } else if (d === 'intermedio') {
    const p = rng.nz(-8, 8);
    const q = rng.nz(-8, 8);
    input = `x^2 ${sign(p + q)}x ${sign(p * q)}`;
    answer = `(x ${sign(p)})(x ${sign(q)})`;
  } else {
    const a = rng.int(2, 6);
    input = `${a * a}x^2 - ${rng.int(1, 9) ** 2}`;
    const b = Math.sqrt(Number(input.split('- ')[1]));
    answer = `(${a}x + ${b})(${a}x - ${b})`;
  }
  return {
    id: `fac-${rng.seed}`,
    topicId: 'factorizacion',
    difficulty: d,
    kind: 'factor',
    prompt: 'Factorizá la expresión:',
    input,
    answer,
  };
}

function genSystem(rng: Rng, d: Difficulty): Exercise {
  const x = rng.nz(d === 'facil' ? 1 : -6, d === 'facil' ? 8 : 8);
  const y = rng.nz(d === 'facil' ? 1 : -6, d === 'facil' ? 8 : 8);
  const a1 = d === 'facil' ? 1 : rng.nz(-4, 4);
  const b1 = d === 'facil' ? 1 : rng.nz(-4, 4);
  let a2 = d === 'facil' ? 1 : rng.nz(-4, 4);
  let b2 = d === 'facil' ? -1 : rng.nz(-4, 4);
  if (a1 * b2 - a2 * b1 === 0) { a2 = a1 + 1; b2 = b1 - 1; }
  const e1 = `${coefStr(a1)} ${b1 < 0 ? '-' : '+'} ${Math.abs(b1) === 1 ? 'y' : `${Math.abs(b1)}y`} = ${a1 * x + b1 * y}`;
  const e2 = `${coefStr(a2)} ${b2 < 0 ? '-' : '+'} ${Math.abs(b2) === 1 ? 'y' : `${Math.abs(b2)}y`} = ${a2 * x + b2 * y}`;
  const sol = solveSystem(parseRelation(e1), parseRelation(e2));
  return {
    id: `sys-${rng.seed}`,
    topicId: 'sistemas',
    difficulty: d,
    kind: 'system',
    prompt: 'Resolvé el sistema:',
    input: e1,
    input2: e2,
    answer: sol.result,
  };
}

function genTranslate(rng: Rng, d: Difficulty): Exercise {
  const n = rng.int(2, 12);
  const templates =
    d === 'facil'
      ? [
          { text: `Un número aumentado en ${n}`, alg: `x + ${n}` },
          { text: `El doble de un número`, alg: '2x' },
          { text: `Un número disminuido en ${n}`, alg: `x - ${n}` },
          { text: `La mitad de un número`, alg: 'x/2' },
        ]
      : d === 'intermedio'
      ? [
          { text: `El triple de un número más ${n}`, alg: `3x + ${n}` },
          { text: `La mitad de un número menos ${n}`, alg: `x/2 - ${n}` },
          { text: `El cuádruple de un número es igual a ${4 * n}`, alg: `4x = ${4 * n}` },
          { text: `El consecutivo de un número es ${n + 1}`, alg: `x + 1 = ${n + 1}` },
        ]
      : [
          { text: `El cuadrado de un número aumentado en ${n}`, alg: `x^2 + ${n}` },
          { text: `El doble de un número, disminuido en ${n}, es igual a ${n}`, alg: `2x - ${n} = ${n}` },
          { text: `Cinco veces un número es mayor que ${5 * n}`, alg: `5x > ${5 * n}` },
        ];
  const t = rng.pick(templates);
  return {
    id: `trad-${rng.seed}`,
    topicId: 'lenguaje-algebraico',
    difficulty: d,
    kind: 'translate',
    prompt: 'Escribí en lenguaje algebraico:',
    input: t.text,
    answer: t.alg,
  };
}

function genFunction(rng: Rng, d: Difficulty): Exercise {
  const m = d === 'facil' ? rng.int(1, 4) : rng.nz(-5, 5);
  const b = rng.nz(-8, 9);
  const x0 = rng.int(-4, 5);
  return {
    id: `fun-${rng.seed}`,
    topicId: 'funciones',
    difficulty: d,
    kind: 'function',
    prompt: `Dada la función y = ${coefStr(m)} ${sign(b)}, ¿cuánto vale y cuando x = ${x0}?`,
    input: `y = ${coefStr(m)} ${sign(b)}`,
    answer: `y = ${m * x0 + b}`,
    answerValue: m * x0 + b,
  };
}

const WORD_TEMPLATES = [
  (rng: Rng) => {
    const price = rng.int(2, 9) * 100;
    const bag = rng.int(2, 9) * 500;
    const qty = rng.int(2, 7);
    const total = price * qty + bag;
    return {
      story: `En una librería, todos los cuadernos cuestan lo mismo. Compraste ${qty} cuadernos y una mochila de $${bag}, y gastaste $${total} en total. ¿Cuánto cuesta cada cuaderno?`,
      input: `${qty}x + ${bag} = ${total}`,
      answer: `x = ${price}`,
      value: price,
    };
  },
  (rng: Rng) => {
    const age = rng.int(8, 25);
    const k = rng.int(2, 4);
    const diff = rng.int(3, 15);
    return {
      story: `La edad de Ana es ${k} veces la de su hermano menos ${diff} años. Si Ana tiene ${k * age - diff} años, ¿cuántos años tiene su hermano?`,
      input: `${k}x - ${diff} = ${k * age - diff}`,
      answer: `x = ${age}`,
      value: age,
    };
  },
  (rng: Rng) => {
    const w = rng.int(3, 15);
    const extra = rng.int(2, 10);
    const per = 2 * (w + (w + extra));
    return {
      story: `Un terreno rectangular tiene ${extra} metros más de largo que de ancho. Si el perímetro es ${per} metros, ¿cuánto mide el ancho?`,
      input: `2x + 2(x + ${extra}) = ${per}`,
      answer: `x = ${w}`,
      value: w,
    };
  },
  (rng: Rng) => {
    const base = rng.int(200, 900) * 10;
    const perHour = rng.int(15, 60) * 10;
    const hours = rng.int(3, 12);
    return {
      story: `Un técnico cobra $${base} fijos por la visita más $${perHour} por cada hora de trabajo. Si la factura fue de $${base + perHour * hours}, ¿cuántas horas trabajó?`,
      input: `${perHour}x + ${base} = ${base + perHour * hours}`,
      answer: `x = ${hours}`,
      value: hours,
    };
  },
  (rng: Rng) => {
    const n = rng.int(5, 40);
    return {
      story: `La suma de tres números consecutivos es ${3 * n + 3}. ¿Cuál es el menor de los tres?`,
      input: `x + (x + 1) + (x + 2) = ${3 * n + 3}`,
      answer: `x = ${n}`,
      value: n,
    };
  },
];

function genWord(rng: Rng, d: Difficulty): Exercise {
  const t = rng.pick(WORD_TEMPLATES)(rng);
  return {
    id: `word-${rng.seed}`,
    topicId: 'problemas',
    difficulty: d,
    kind: 'word',
    prompt: 'Planteá la ecuación y resolvela:',
    story: t.story,
    input: t.input,
    answer: t.answer,
    answerValue: t.value,
  };
}

// ---------------------------------------------------------------------------

const GENERATORS: Record<string, (rng: Rng, d: Difficulty) => Exercise> = {
  ecuaciones: genEquation,
  inecuaciones: genInequality,
  reduccion: genSimplify,
  expresiones: genSimplify,
  terminos: genSimplify,
  distributiva: genExpand,
  'productos-notables': genExpand,
  factorizacion: genFactor,
  sistemas: genSystem,
  'lenguaje-algebraico': genTranslate,
  funciones: genFunction,
  'plano-cartesiano': genFunction,
  problemas: genWord,
  'conceptos-basicos': genSimplify,
  'variables-constantes': genSimplify,
};

/** Temas que tienen generador propio. */
export const GENERATABLE_TOPICS = Object.keys(GENERATORS);

export function generateExercise(topicId: string, difficulty: Difficulty, seed?: number): Exercise {
  const gen = GENERATORS[topicId] ?? genEquation;
  const rng = new Rng(seed);
  // Reintentamos si el generador produce algo degenerado (por ejemplo 0 = 0).
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      const ex = gen(rng, difficulty);
      if (ex.answer && !ex.answer.includes('Infinitas') && !ex.answer.includes('Sin solución')) return ex;
    } catch {
      /* probamos con otra semilla */
    }
  }
  return genEquation(new Rng(), difficulty);
}

/** Compara la respuesta escrita por el estudiante con la correcta, con tolerancia de formato. */
export function checkAnswer(exercise: Exercise, given: string): boolean {
  const norm = (s: string) =>
    s.toLowerCase().replace(/\s+/g, '').replace(/[²]/g, '^2').replace(/·/g, '*').replace(/,/g, '.');
  const g = norm(given);
  if (g === norm(exercise.answer)) return true;
  // "x = 5" vs "5"
  const bare = norm(exercise.answer).split('=').pop() ?? '';
  if (g === bare) return true;
  if (exercise.answerValue !== undefined) {
    const asNum = Number(g.replace(/^[a-z]=/, ''));
    if (!Number.isNaN(asNum) && Math.abs(asNum - exercise.answerValue) < 1e-9) return true;
  }
  // Equivalencia algebraica real (para simplificaciones escritas en otro orden).
  try {
    const a = polyToString(toPoly(parseExpression(given)));
    const b = polyToString(toPoly(parseExpression(exercise.answer)));
    if (a === b) return true;
  } catch {
    /* no era una expresión */
  }
  return false;
}

export const __genTest = { fracToString };
