/**
 * Factorización con explicación visual.
 *
 * Factorizar es la operación inversa de la distributiva: en vez de romper un
 * producto en sumas, buscamos volver a armar el producto. Por eso cada resultado
 * se muestra junto al "modelo de área": un rectángulo cuyo área total es el
 * trinomio y cuyos lados son los factores. Ahí se ve, literalmente, de dónde salen
 * los números.
 */

import {
  coefOf, constantOf, polyDegree, polyToLatex, polyToString, polyVars, toPoly, type Poly,
} from './poly';
import { fracToString, isInt, isNeg, isZero, toNumber, type Frac } from './frac';
import type { Node } from './ast';
import { nodeToLatex, nodeToString } from './printer';
import type { Solution, Step, StepVisual } from './types';
import { AlgebraError } from './types';

function gcdInt(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { const t = b; b = a % b; a = t; }
  return a;
}

/** Todos los pares de enteros (p, q) con p·q = c. */
function factorPairs(c: number): [number, number][] {
  const out: [number, number][] = [];
  const abs = Math.abs(c);
  if (abs === 0) return [[0, 0]];
  for (let i = 1; i <= abs; i++) {
    if (abs % i === 0) {
      const j = abs / i;
      out.push([i, c / i]);
      if (i !== j) out.push([-i, c / -i]);
    }
  }
  return out;
}

function isPerfectSquare(n: number): number | null {
  if (n < 0) return null;
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : null;
}

const signed = (n: number) => (n < 0 ? `- ${Math.abs(n)}` : `+ ${n}`);
const inParen = (n: number, v = 'x') => (n < 0 ? `(${v} - ${Math.abs(n)})` : `(${v} + ${n})`);

export function factor(node: Node): Solution {
  const p = toPoly(node);
  const vars = polyVars(p);
  const original = nodeToString(node);
  const steps: Step[] = [];
  let n = 1;

  steps.push({
    n: n++,
    title: 'Qué significa factorizar',
    rule: 'Factorizar = escribir una suma como un producto',
    text: original,
    latex: nodeToLatex(node),
    explain:
      'Factorizar es el camino inverso de la distributiva. En vez de romper paréntesis, los volvemos a armar: ' +
      'buscamos qué cosas multiplicadas entre sí dan esta expresión.',
    why:
      'Sirve para resolver ecuaciones. Si lográs escribir algo como (A)(B) = 0, entonces sabés que A = 0 o B = 0, ' +
      'porque la única forma de que un producto dé cero es que alguno de los factores sea cero. ' +
      'Ese truco no existe mientras la expresión esté escrita como suma.',
    hint: 'Primer reflejo siempre: ¿hay algo que se repita en todos los términos? Eso es el factor común.',
  });

  if (vars.length > 1) {
    throw new AlgebraError(
      'Por ahora Álgebra Lab factoriza expresiones de una sola variable.',
      'Probá con algo como x² + 5x + 6 o 4x² - 9.',
    );
  }
  const v = vars[0] ?? 'x';

  // ---- 1. Factor común ------------------------------------------------------
  const coefs = p.map((m) => m.coef);
  if (coefs.some((c) => !isInt(c))) {
    throw new AlgebraError('Para factorizar necesito coeficientes enteros.', 'Probá multiplicando todo por el denominador primero.');
  }
  const nums = coefs.map((c) => c.n);
  let g = nums.reduce((acc, x) => gcdInt(acc, x), 0);
  if (g === 0) g = 1;
  const minExp = p.length ? Math.min(...p.map((m) => m.vars[v] ?? 0)) : 0;
  const allNegative = nums.every((x) => x < 0);
  const common = allNegative ? -g : g;

  let rest = p;
  if (Math.abs(common) !== 1 || minExp > 0) {
    rest = p.map((m) => {
      const vars2 = { ...m.vars };
      if (minExp > 0) {
        vars2[v] = (vars2[v] ?? 0) - minExp;
        if (vars2[v] === 0) delete vars2[v];
      }
      return { coef: { n: m.coef.n / common, d: 1 } as Frac, vars: vars2 };
    });
    const commonText = `${common === 1 ? '' : common === -1 ? '-' : common}${minExp > 0 ? (minExp === 1 ? v : `${v}^${minExp}`) : ''}` || '1';
    steps.push({
      n: n++,
      title: 'Sacamos el factor común',
      rule: 'ab + ac = a(b + c)',
      text: `${commonText}(${polyToString(rest)})`,
      latex: `${commonText}\\left(${polyToLatex(rest)}\\right)`,
      explain: `Todos los términos se pueden dividir por ${commonText}. Lo sacamos afuera del paréntesis y adentro queda lo que sobra de cada término.`,
      why:
        `Es exactamente la distributiva leída al revés. Si multiplicás ${commonText} por cada término de adentro del paréntesis, ` +
        `volvés a obtener ${polyToString(p)}. Comprobarlo así es la mejor forma de saber si factorizaste bien.`,
      hint: 'El factor común numérico es el máximo común divisor de los coeficientes. El literal es la letra con el menor exponente que aparece.',
    });
  }

  const deg = polyDegree(rest);

  // ---- 2. Diferencia de cuadrados ------------------------------------------
  if (deg === 2) {
    const a = coefOf(rest, v, 2);
    const b = coefOf(rest, v, 1);
    const c = constantOf(rest);
    const an = a.n, bn = b.n, cn = c.n;

    if (bn === 0 && cn < 0) {
      const ra = isPerfectSquare(an);
      const rc = isPerfectSquare(-cn);
      if (ra && rc) {
        const f1 = `(${ra === 1 ? '' : ra}${v} + ${rc})`;
        const f2 = `(${ra === 1 ? '' : ra}${v} - ${rc})`;
        steps.push({
          n: n++,
          title: 'Es una diferencia de cuadrados',
          rule: 'a² - b² = (a + b)(a - b)',
          operation: `${polyToString(rest)} = (${ra === 1 ? '' : ra}${v})² - ${rc}²`,
          operationLatex: `${polyToLatex(rest)} = \\left(${ra === 1 ? '' : ra}${v}\\right)^2 - ${rc}^2`,
          text: `${f1}${f2}`,
          latex: `${f1}${f2}`,
          explain: `${polyToString(rest)} es un cuadrado menos otro cuadrado: (${ra === 1 ? '' : ra}${v})² - ${rc}². Eso siempre factoriza como suma por diferencia.`,
          why:
            'Si desarrollás (a + b)(a - b) obtenés a² - ab + ab - b². Los términos del medio se cancelan porque son opuestos, ' +
            'y queda a² - b². Por eso funciona siempre, y por eso una SUMA de cuadrados (a² + b²) no se puede factorizar así: ' +
            'ahí los términos del medio no se cancelarían.',
          hint: `¿Los dos términos son cuadrados perfectos y están restándose?`,
          visual: areaVisual([`${ra === 1 ? '' : ra}${v}`, `${rc}`], [`${ra === 1 ? '' : ra}${v}`, `-${rc}`], v),
        });
        return finish(steps, node, `${prefix(common, minExp, v)}${f1}${f2}`, original,
          'Comprobalo desarrollando: los términos del medio se cancelan y volvés al original.');
      }
    }

    // ---- 3. Trinomio ------------------------------------------------------
    if (an !== 0 && Number.isInteger(bn) && Number.isInteger(cn)) {
      const target = an * cn;
      const pairs = factorPairs(target).filter(([x, y]) => x + y === bn);
      const pair = pairs[0];

      // Búsqueda mostrada al estudiante
      const searchRows = factorPairs(cn)
        .filter(([x]) => x > 0 || cn < 0)
        .slice(0, 10)
        .map(([x, y]) => `${x} · ${y} = ${cn}  →  ${x} + ${y} = ${x + y}${x + y === bn ? '  ✓' : ''}`);

      if (an === 1 && pair) {
        const [pv, qv] = pair;
        const f1 = inParen(pv, v);
        const f2 = inParen(qv, v);
        steps.push({
          n: n++,
          title: 'Buscamos dos números que multiplicados den el término independiente y sumados den el del medio',
          rule: 'x² + (p + q)x + pq = (x + p)(x + q)',
          operation: searchRows.join('\n'),
          text: `${f1}${f2}`,
          latex: `${f1}${f2}`,
          explain:
            `Necesitamos dos números que multiplicados den ${cn} y sumados den ${bn}. ` +
            `Esos números son ${pv} y ${qv}: ${pv} · ${qv} = ${cn} y ${pv} + ${qv} = ${bn}. ` +
            `Por eso la factorización es ${f1}${f2}.`,
          why:
            `¿De dónde sale esa condición? Desarrollá (x + p)(x + q): te da x² + qx + px + pq = x² + (p+q)x + pq. ` +
            `Comparando con x² + ${bn}x + ${cn}, el término del medio te obliga a que p + q = ${bn}, ` +
            `y el término independiente a que p · q = ${cn}. Los dos números no salen de la nada: salen de esas dos condiciones.`,
          hint:
            cn > 0
              ? `Como ${cn} es positivo, los dos números tienen el mismo signo (y ese signo es el de ${bn}).`
              : `Como ${cn} es negativo, uno de los dos números es positivo y el otro negativo.`,
          visual: areaVisual([v, `${pv}`], [v, `${qv}`], v),
        });
        return finish(steps, node, `${prefix(common, minExp, v)}${f1}${f2}`, original,
          `Comprobalo desarrollando ${f1}${f2}: tenés que volver a ${polyToString(rest)}.`);
      }

      if (pair) {
        const [pv, qv] = pair;
        // ax² + bx + c con a ≠ 1: método del producto a·c
        const g1 = gcdInt(an, pv) * (an < 0 ? -1 : 1);
        const A = an / g1, B = pv / g1;
        const g2 = gcdInt(qv, cn) || 1;
        const C = qv / g2, D = cn / g2;
        const okShape = A * D === an * cn / (B * C || 1);
        const f1 = `(${A === 1 ? '' : A}${v} ${signed(B)})`;
        const f2 = `(${C === 1 ? '' : C === -1 ? '-' : C}${v} ${signed(D)})`;
        steps.push({
          n: n++,
          title: `Descomponemos el término del medio (método del producto a·c)`,
          rule: 'ax² + bx + c: buscar p y q con p·q = a·c y p + q = b',
          operation: `${polyToString(rest)} = ${an === 1 ? '' : an}${v}² ${signed(pv)}${v} ${signed(qv)}${v} ${signed(cn)}`,
          text: okShape ? `${f1}${f2}` : `${v} = ${fracToString({ n: -pv, d: an } as Frac)} o ${v} = ${fracToString({ n: -qv, d: 1 } as Frac)}`,
          latex: okShape ? `${f1}${f2}` : '',
          explain:
            `Cuando el coeficiente de ${v}² no es 1, se multiplica a·c = ${an}·${cn} = ${target} y se buscan dos números ` +
            `que multiplicados den ${target} y sumados den ${bn}: son ${pv} y ${qv}. ` +
            `Con eso partimos el término del medio en dos y agrupamos de a pares.`,
          why:
            'Partir el término del medio en dos permite agrupar los cuatro términos de a dos, sacar factor común en cada grupo, ' +
            'y descubrir que ambos grupos comparten el mismo paréntesis. Ese paréntesis compartido es uno de los factores.',
          hint: `Primero calculá a·c = ${target}, y recién después buscá los dos números.`,
        });
        return finish(steps, node, `${prefix(common, minExp, v)}${f1}${f2}`, original,
          'Comprobalo desarrollando el producto.');
      }

      // No factoriza en enteros
      const disc = bn * bn - 4 * an * cn;
      steps.push({
        n: n++,
        title: 'Este trinomio no factoriza con números enteros',
        rule: 'Discriminante Δ = b² - 4ac',
        text: polyToString(rest),
        latex: polyToLatex(rest),
        explain:
          `No existen dos enteros que multiplicados den ${target} y sumados den ${bn}. ` +
          `El discriminante es Δ = ${bn}² - 4·${an}·${cn} = ${disc}${disc < 0 ? ', y al ser negativo el trinomio no tiene raíces reales' : ', y al no ser un cuadrado perfecto las raíces son irracionales'}.`,
        why:
          'No todo trinomio factoriza "lindo". Que no encuentres los dos números no significa que te equivocaste: ' +
          'significa que este trinomio necesita la fórmula general en vez del método de los dos números.',
        hint: 'Probá listar todos los pares de divisores del término independiente antes de rendirte.',
      });
      return finish(steps, node, polyToString(p), original, 'No hay factorización con enteros.');
    }
  }

  steps.push({
    n: n++,
    title: 'Hasta acá llega la factorización',
    rule: 'Forma factorizada',
    text: `${prefix(common, minExp, v)}${common !== 1 || minExp > 0 ? `(${polyToString(rest)})` : polyToString(rest)}`,
    latex: polyToLatex(p),
    explain: 'No se puede seguir factorizando con las técnicas de álgebra básica.',
    why: 'Una expresión está completamente factorizada cuando ninguno de sus factores se puede volver a partir.',
    hint: 'Revisá si quedó algún factor común sin sacar.',
  });
  return finish(steps, node, polyToString(p), original, '');
}

function prefix(common: number, minExp: number, v: string): string {
  const num = common === 1 ? '' : common === -1 ? '-' : String(common);
  const lit = minExp === 0 ? '' : minExp === 1 ? v : `${v}^${minExp}`;
  return num + lit;
}

function areaVisual(width: string[], height: string[], v: string): StepVisual {
  const cells = height.map((h) =>
    width.map((w) => {
      const isVarW = w.includes(v);
      const isVarH = h.includes(v);
      if (isVarW && isVarH) return `${v}²`;
      if (isVarW) return `${h}${v}`.replace('--', '');
      if (isVarH) return `${w}${v}`.replace('--', '');
      const nw = Number(w), nh = Number(h);
      return String(nw * nh);
    }),
  );
  return {
    type: 'area',
    width,
    height,
    cells,
    caption:
      'El área total del rectángulo es el trinomio; los lados son los factores. Los dos rectángulos del medio, sumados, dan el término del medio.',
  };
}

function finish(steps: Step[], node: Node, result: string, original: string, note: string): Solution {
  return {
    input: original,
    inputLatex: nodeToLatex(node),
    steps,
    kind: 'factored',
    result,
    resultLatex: result,
    interpretation:
      `${original} factorizado queda ${result}. ` +
      (note ? note : '') +
      ' Las dos formas valen exactamente lo mismo para cualquier valor de la variable.',
  };
}

/** Detecta qué producto notable es una expresión, para la sección de teoría. */
export function identifyNotableProduct(p: Poly, v = 'x'): string | null {
  if (polyDegree(p) !== 2) return null;
  const a = coefOf(p, v, 2), b = coefOf(p, v, 1), c = constantOf(p);
  if (isZero(b) && isNeg(c) && isPerfectSquare(a.n) && isPerfectSquare(-c.n)) {
    return 'Diferencia de cuadrados: a² - b² = (a + b)(a - b)';
  }
  const ra = isPerfectSquare(a.n);
  const rc = isPerfectSquare(Math.abs(c.n));
  if (ra && rc && Math.abs(b.n) === 2 * ra * rc && c.n > 0) {
    return isNeg(b)
      ? 'Trinomio cuadrado perfecto: (a - b)² = a² - 2ab + b²'
      : 'Trinomio cuadrado perfecto: (a + b)² = a² + 2ab + b²';
  }
  return null;
}

export const __factorTest = { factorPairs, isPerfectSquare, toNumber };
