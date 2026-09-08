/**
 * Traductor entre lenguaje común y lenguaje algebraico.
 *
 * No es un traductor "mágico": es un sistema de reglas explícitas. Y eso es una
 * ventaja pedagógica, porque puede mostrar EXACTAMENTE qué regla aplicó en cada
 * pedazo de la frase. El estudiante no ve un resultado que sale de la nada:
 * ve "el doble de → 2·", "aumentado en → +", y así aprende el mapeo.
 */

import { MULTIPLIERS, DIVISORS, WORD_TO_NUMBER, normalizeText, numberToWords } from './words';
import { tryParseAny } from './parser';
import { coefOf, constantOf, polyDegree, polyToString, sortPoly, toPoly, type Poly } from './poly';
import { fracToString, isNeg, isOne, isZero, fAbs, type Frac } from './frac';
import type { Node } from './ast';

export interface TranslationRule {
  /** el pedazo de frase que se reconoció */
  phrase: string;
  /** en qué se convierte */
  symbol: string;
  /** por qué */
  why: string;
}

export interface Translation {
  ok: boolean;
  /** expresión algebraica resultante */
  result: string;
  /** reglas aplicadas, en orden */
  rules: TranslationRule[];
  /** palabras que no supo interpretar */
  unknown: string[];
  note?: string;
}

// ---------------------------------------------------------------------------
// Español -> Álgebra
// ---------------------------------------------------------------------------

interface Rewrite {
  re: RegExp;
  to: string | ((m: RegExpMatchArray) => string);
  why: string;
}

const UNKNOWN_NUMBER = '(?:un|el|los|algun|cierto|cualquier)?\\s*(?:numero|numeros|valor|cantidad)';

const RULES: Rewrite[] = [
  // --- Potencias (van primero: "el cuadrado de un número" antes que "un número") ---
  { re: new RegExp(`el cuadrado de ${UNKNOWN_NUMBER}`, 'g'), to: 'x^2', why: '"el cuadrado de" es multiplicar el número por sí mismo: x·x = x²' },
  { re: new RegExp(`${UNKNOWN_NUMBER} al cuadrado`, 'g'), to: 'x^2', why: '"al cuadrado" es el exponente 2' },
  { re: new RegExp(`el cubo de ${UNKNOWN_NUMBER}`, 'g'), to: 'x^3', why: '"el cubo de" es el exponente 3' },
  { re: new RegExp(`${UNKNOWN_NUMBER} al cubo`, 'g'), to: 'x^3', why: '"al cubo" es el exponente 3' },

  // --- Multiplicadores: el doble, el triple, ... ---
  {
    re: new RegExp(`(?:el|la)?\\s*(${Object.keys(MULTIPLIERS).join('|')})\\s*de\\s*`, 'g'),
    to: (m) => `${MULTIPLIERS[m[1]!]}*`,
    why: '"el doble/triple/cuádruple de" significa multiplicar por 2, 3, 4…',
  },
  // --- Divisores: la mitad, la tercera parte, ... ---
  {
    re: new RegExp(`(?:la|el|un|una)?\\s*(${Object.keys(DIVISORS).join('|')})\\s*(?:parte)?\\s*de\\s*(${UNKNOWN_NUMBER})`, 'g'),
    to: (m) => `x/${DIVISORS[m[1]!]}`,
    why: '"la mitad / la tercera parte de" significa dividir por 2, 3, …',
  },

  // --- Consecutivos ---
  { re: new RegExp(`(?:el )?(?:consecutivo|siguiente|sucesor) de ${UNKNOWN_NUMBER}`, 'g'), to: '(x + 1)', why: 'el número siguiente a x es x + 1' },
  { re: new RegExp(`(?:el )?(?:anterior|antecesor) de ${UNKNOWN_NUMBER}`, 'g'), to: '(x - 1)', why: 'el número anterior a x es x - 1' },

  // --- El número desconocido ---
  { re: new RegExp(UNKNOWN_NUMBER, 'g'), to: 'x', why: 'a la cantidad desconocida le ponemos una letra: x' },

  // --- Sumas ---
  { re: /\b(?:aumentado en|incrementado en|sumado (?:a|con)|mas|adicionado (?:a|con)|y)\b/g, to: '+', why: '"aumentado en / más / sumado a" indican una suma' },
  { re: /\bla suma de\b/g, to: '', why: '"la suma de A y B" se escribe A + B' },

  // --- Restas ---
  { re: /\b(?:disminuido en|reducido en|menos|restado(?:le)?|quitado)\b/g, to: '-', why: '"disminuido en / menos" indican una resta' },
  { re: /\bla diferencia entre\b/g, to: '', why: '"la diferencia entre A y B" se escribe A - B' },

  // --- Multiplicación / división ---
  { re: /\b(?:multiplicado por|por|veces)\b/g, to: '*', why: '"multiplicado por" es una multiplicación' },
  { re: /\bel producto (?:de|entre)\b/g, to: '', why: '"el producto de A y B" se escribe A · B' },
  { re: /\b(?:dividido (?:por|entre)|sobre)\b/g, to: '/', why: '"dividido por" es una división' },
  { re: /\bel cociente (?:de|entre)\b/g, to: '', why: '"el cociente entre A y B" se escribe A / B' },

  // --- Igualdades y desigualdades ---
  { re: /\b(?:es igual a|es igual que|equivale a|da como resultado|resulta ser|resulta|da|es)\b/g, to: '=', why: '"es igual a / da / es" se traduce como el signo =' },
  { re: /\b(?:es mayor o igual que|es mayor o igual a|es al menos|como minimo)\b/g, to: '>=', why: '"al menos / como mínimo" es ≥' },
  { re: /\b(?:es menor o igual que|es menor o igual a|es a lo sumo|como maximo|no supera)\b/g, to: '<=', why: '"a lo sumo / como máximo / no supera" es ≤' },
  { re: /\b(?:es mayor que|es mayor a|supera a|supera)\b/g, to: '>', why: '"es mayor que / supera" es >' },
  { re: /\b(?:es menor que|es menor a)\b/g, to: '<', why: '"es menor que" es <' },
];

const FILLER = /\b(?:el|la|los|las|un|una|unos|unas|de|del|al|a|que|se|lo|su|cual|es|son|entonces|por lo tanto|obtiene|obtenemos|tengo|tenemos)\b/g;

export function textToAlgebra(input: string): Translation {
  const rules: TranslationRule[] = [];
  let s = normalizeText(input).replace(/[.;:!¡¿?]/g, ' ');

  // Números escritos con palabras -> dígitos (los compuestos primero).
  const numberWords = Object.keys(WORD_TO_NUMBER).sort((a, b) => b.length - a.length);
  for (const w of numberWords) {
    const re = new RegExp(`\\b${w}\\b`, 'g');
    if (re.test(s)) {
      // "un/una" solo se traduce a 1 si no forma parte de "un número".
      if ((w === 'un' || w === 'una') && /\b(un|una)\s+(numero|valor|cantidad)/.test(s)) continue;
      s = s.replace(re, String(WORD_TO_NUMBER[w]));
      rules.push({ phrase: w, symbol: String(WORD_TO_NUMBER[w]), why: 'número escrito con palabras' });
    }
  }

  for (const rule of RULES) {
    const matches = [...s.matchAll(rule.re)];
    if (matches.length === 0) continue;
    for (const m of matches) {
      const symbol = typeof rule.to === 'function' ? rule.to(m) : rule.to;
      if (m[0].trim()) rules.push({ phrase: m[0].trim(), symbol: symbol.trim() || '(agrupación)', why: rule.why });
    }
    s = s.replace(rule.re, (...args) => {
      const m = args.slice(0, -2) as unknown as RegExpMatchArray;
      return typeof rule.to === 'function' ? ` ${rule.to(m)} ` : ` ${rule.to} `;
    });
  }

  s = s.replace(FILLER, ' ');

  // Palabras que quedaron sin traducir.
  const unknown = [...new Set((s.match(/[a-z]{2,}/g) ?? []).filter((w) => w !== 'x'))];

  let result = s
    .replace(/[a-z]{2,}/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([+\-*/=<>])\s*/g, ' $1 ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/([+\-*/])\s*([+\-*/])/g, '$1')
    .replace(/^\s*[+*/]\s*/, '')
    .replace(/\s*[+\-*/]\s*$/, '')
    .replace(/<\s*=/, '<=')
    .replace(/>\s*=/, '>=')
    .trim();

  // Multiplicación implícita más natural: "2 * x" -> "2x"
  result = result.replace(/(\d)\s*\*\s*x/g, '$1x').replace(/\s+/g, ' ').trim();

  const parsed = tryParseAny(result);
  return {
    ok: parsed.ok && result.length > 0,
    result,
    rules,
    unknown,
    note: parsed.ok
      ? undefined
      : `No pude armar una expresión válida${unknown.length ? `. No entendí: ${unknown.join(', ')}` : ''}.`,
  };
}

// ---------------------------------------------------------------------------
// Álgebra -> Español
// ---------------------------------------------------------------------------

const MULT_WORD: Record<number, string> = {
  2: 'el doble', 3: 'el triple', 4: 'el cuádruple', 5: 'el quíntuple', 6: 'el séxtuple',
  7: 'el séptuple', 8: 'el óctuple', 10: 'el décuplo',
};
const DIV_WORD: Record<number, string> = {
  2: 'la mitad', 3: 'la tercera parte', 4: 'la cuarta parte', 5: 'la quinta parte', 10: 'la décima parte',
};

function describeCoefficient(c: Frac, v: string): string {
  const abs = fAbs(c);
  if (isOne(abs)) return `un número${v !== 'x' ? ` (${v})` : ''}`;
  if (abs.d === 1 && MULT_WORD[abs.n]) return `${MULT_WORD[abs.n]} de un número`;
  if (abs.n === 1 && DIV_WORD[abs.d]) return `${DIV_WORD[abs.d]} de un número`;
  if (abs.d === 1) return `${numberToWords(abs.n)} veces un número`;
  return `${numberToWords(abs.n)} ${abs.d === 2 ? 'medios' : `${numberToWords(abs.d)}avos`} de un número`;
}

/** Convierte un polinomio a una frase en castellano. */
export function polyToText(p: Poly, v = 'x'): string {
  const sorted = sortPoly(p);
  if (sorted.length === 0) return 'cero';

  const deg = polyDegree(p);
  if (deg === 2) {
    const a = coefOf(p, v, 2), b = coefOf(p, v, 1), c = constantOf(p);
    const parts: string[] = [];
    parts.push(isOne(fAbs(a)) ? 'el cuadrado de un número' : `${numberToWords(Math.abs(a.n))} veces el cuadrado de un número`);
    if (!isZero(b)) parts.push(`${isNeg(b) ? 'disminuido en' : 'aumentado en'} ${describeCoefficient(b, v).replace('de un número', 'de ese número')}`);
    if (!isZero(c)) parts.push(`${isNeg(c) ? 'menos' : 'más'} ${numberToWords(Math.abs(c.n))}`);
    return capitalize(parts.join(' '));
  }

  const a = coefOf(p, v, 1);
  const c = constantOf(p);
  if (isZero(a)) return capitalize(numberToWords(c.n));

  let out = describeCoefficient(a, v);
  if (isNeg(a)) out = `el opuesto de ${out}`;
  if (!isZero(c)) {
    const word = isNeg(c) ? 'disminuido en' : 'aumentado en';
    out += ` ${word} ${fracToString(fAbs(c)).includes('/') ? fracToString(fAbs(c)) : numberToWords(Math.abs(c.n))}`;
  }
  return capitalize(out);
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Convierte una ecuación completa a lenguaje común. */
export function algebraToText(input: string): Translation {
  const parsed = tryParseAny(input);
  if (!parsed.ok) {
    return { ok: false, result: '', rules: [], unknown: [], note: parsed.error };
  }
  const rules: TranslationRule[] = [];

  if (parsed.relation) {
    const l = polyToText(toPoly(parsed.relation.left));
    const r = polyToText(toPoly(parsed.relation.right));
    const verb =
      parsed.relation.op === '='
        ? 'es igual a'
        : parsed.relation.op === '>'
        ? 'es mayor que'
        : parsed.relation.op === '<'
        ? 'es menor que'
        : parsed.relation.op === '>='
        ? 'es mayor o igual que'
        : 'es menor o igual que';
    rules.push({ phrase: parsed.relation.op, symbol: verb, why: 'el signo relacional se lee como una comparación' });
    return { ok: true, result: `${l} ${verb} ${r.toLowerCase()}.`, rules, unknown: [] };
  }

  const p = toPoly(parsed.expression as Node);
  const a = coefOf(p, 'x', 1);
  if (!isZero(a) && !isOne(fAbs(a))) {
    rules.push({
      phrase: polyToString(p),
      symbol: describeCoefficient(a, 'x'),
      why: 'el coeficiente indica cuántas veces se toma el número',
    });
  }
  return { ok: true, result: `${polyToText(p)}.`, rules, unknown: [] };
}

/** Ejemplos listos para la sección del traductor. */
export const TRANSLATOR_EXAMPLES: { text: string; algebra: string }[] = [
  { text: 'El doble de un número más cinco', algebra: '2x + 5' },
  { text: 'La mitad de un número menos tres', algebra: 'x/2 - 3' },
  { text: 'El triple de un número es igual a dieciocho', algebra: '3x = 18' },
  { text: 'Un número aumentado en siete', algebra: 'x + 7' },
  { text: 'El cuádruple de un número disminuido en dos', algebra: '4x - 2' },
  { text: 'El cuadrado de un número más uno', algebra: 'x^2 + 1' },
  { text: 'El consecutivo de un número es veinte', algebra: 'x + 1 = 20' },
  { text: 'Cinco veces un número es mayor que treinta', algebra: '5x > 30' },
];
