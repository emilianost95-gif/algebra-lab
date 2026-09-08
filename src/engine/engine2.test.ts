import { describe, expect, it } from 'vitest';
import { parseExpression, parseRelation } from './parser';
import { solveSystem } from './systems';
import { factor } from './factor';
import { checkStep, areEquivalent, verifySolution } from './errors';
import { textToAlgebra, algebraToText } from './translator';
import { generateExercise, checkAnswer, Rng, GENERATABLE_TOPICS } from './generator';
import { frac } from './frac';
import { polyToString, toPoly } from './poly';

describe('sistemas de ecuaciones', () => {
  it('resuelve el ejemplo del enunciado', () => {
    const sol = solveSystem(parseRelation('x + y = 10'), parseRelation('x - y = 2'));
    expect(sol.result).toBe('x = 6, y = 4');
  });
  it('resuelve con coeficientes', () => {
    const sol = solveSystem(parseRelation('2x + 3y = 12'), parseRelation('x - y = 1'));
    expect(sol.result).toBe('x = 3, y = 2');
  });
  it('detecta rectas paralelas', () => {
    expect(solveSystem(parseRelation('x + y = 1'), parseRelation('2x + 2y = 5')).kind).toBe('none');
  });
  it('detecta la misma recta dos veces', () => {
    expect(solveSystem(parseRelation('x + y = 1'), parseRelation('2x + 2y = 2')).kind).toBe('infinite');
  });
  it('deja datos para graficar', () => {
    const sol = solveSystem(parseRelation('x + y = 10'), parseRelation('x - y = 2'));
    const v = sol.steps.at(-1)!.visual;
    expect(v?.type).toBe('lines');
    expect((v as any).point).toEqual({ x: 6, y: 4 });
  });
});

describe('factorización', () => {
  it('factoriza el trinomio del enunciado', () => {
    expect(factor(parseExpression('x^2 + 5x + 6')).result).toBe('(x + 2)(x + 3)');
  });
  it('factoriza con un signo negativo', () => {
    expect(factor(parseExpression('x^2 - x - 6')).result).toBe('(x + 2)(x - 3)');
  });
  it('reconoce la diferencia de cuadrados', () => {
    expect(factor(parseExpression('4x^2 - 9')).result).toBe('(2x + 3)(2x - 3)');
  });
  it('saca factor común', () => {
    const sol = factor(parseExpression('6x + 9'));
    expect(sol.steps.some((s) => s.title.includes('factor común'))).toBe(true);
  });
  it('avisa cuando no factoriza en enteros', () => {
    const sol = factor(parseExpression('x^2 + x + 1'));
    expect(sol.steps.at(-1)!.title).toContain('no factoriza');
  });
  it('genera el modelo de área', () => {
    const sol = factor(parseExpression('x^2 + 5x + 6'));
    const v = sol.steps.find((s) => s.visual?.type === 'area')!.visual as any;
    expect(v.cells[0][0]).toBe('x²');
  });
});

describe('detector de errores', () => {
  it('acepta un paso correcto', () => {
    expect(checkStep('2x + 5 = 15', '2x = 10').severity).toBe('ok');
  });
  it('detecta el error de signo del enunciado', () => {
    const d = checkStep('2x + 5 = 15', '2x = 15 + 5');
    expect(d.severity).toBe('error');
    expect(d.title).toContain('signo');
    expect(d.correctLine).toBe('2x = 10');
  });
  it('detecta operación en un solo lado', () => {
    const d = checkStep('2x + 5 = 15', '2x = 15');
    expect(d.title).toContain('un solo lado');
  });
  it('detecta restar en vez de dividir', () => {
    const d = checkStep('3x = 18', '0 = 15');
    expect(d.title).toContain('multiplicación');
  });
  it('detecta suma de términos no semejantes', () => {
    const d = checkStep('2x + 5 = 15', '7x = 15');
    expect(d.title).toContain('no son semejantes');
  });
  it('acepta caminos alternativos válidos', () => {
    expect(checkStep('2x + 5 = 15', '4x + 10 = 30').severity).toBe('ok');
  });
  it('reconoce equivalencia', () => {
    expect(areEquivalent(parseRelation('2x = 10'), parseRelation('x = 5'))).toBe(true);
    expect(areEquivalent(parseRelation('2x = 10'), parseRelation('x = 6'))).toBe(false);
  });
  it('verifica una solución propuesta', () => {
    expect(verifySolution(parseRelation('3x + 5 = 20'), frac(5), 'x').ok).toBe(true);
    expect(verifySolution(parseRelation('3x + 5 = 20'), frac(4), 'x').ok).toBe(false);
  });
});

describe('traductor', () => {
  const t = (s: string) => textToAlgebra(s).result;

  it('traduce los ejemplos del enunciado', () => {
    expect(polyToString(toPoly(parseExpression(t('El doble de un número más cinco'))))).toBe('2x + 5');
    expect(polyToString(toPoly(parseExpression(t('La mitad de un número menos tres'))))).toBe('(1/2)x - 3');
  });
  it('traduce ecuaciones', () => {
    const r = textToAlgebra('El triple de un número es igual a 18');
    expect(r.ok).toBe(true);
    expect(r.result.replace(/\s/g, '')).toBe('3x=18');
  });
  it('explica qué regla aplicó', () => {
    const r = textToAlgebra('El doble de un número más cinco');
    expect(r.rules.length).toBeGreaterThan(0);
    expect(r.rules.some((x) => x.symbol.includes('2'))).toBe(true);
  });
  it('traduce de álgebra a castellano', () => {
    expect(algebraToText('4x + 7').result.toLowerCase()).toContain('cuádruple');
    expect(algebraToText('3x = 18').result.toLowerCase()).toContain('igual');
  });
});

describe('generador de ejercicios', () => {
  it('genera ejercicios resolubles en todos los temas y dificultades', () => {
    for (const topic of GENERATABLE_TOPICS) {
      for (const d of ['facil', 'intermedio', 'dificil'] as const) {
        for (let i = 0; i < 8; i++) {
          const ex = generateExercise(topic, d, 1000 + i * 37);
          expect(ex.answer, `${topic}/${d}`).toBeTruthy();
          expect(ex.input, `${topic}/${d}`).toBeTruthy();
        }
      }
    }
  });
  it('es reproducible con la misma semilla', () => {
    expect(generateExercise('ecuaciones', 'facil', 42).input).toBe(generateExercise('ecuaciones', 'facil', 42).input);
  });
  it('acepta respuestas escritas de varias formas', () => {
    const ex = generateExercise('ecuaciones', 'facil', 7);
    expect(checkAnswer(ex, ex.answer)).toBe(true);
    expect(checkAnswer(ex, ex.answer.split('= ')[1]!)).toBe(true);
    expect(checkAnswer(ex, 'cualquier cosa')).toBe(false);
  });
  it('el rng con semilla es determinista', () => {
    expect(new Rng(5).int(1, 100)).toBe(new Rng(5).int(1, 100));
  });
});
