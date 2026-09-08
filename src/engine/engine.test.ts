import { describe, expect, it } from 'vitest';
import { parseAny, parseExpression, parseRelation, tryParseAny } from './parser';
import { nodeToString } from './printer';
import { polyToString, toPoly, polyEqual } from './poly';
import { fracToString, frac, fAdd, fMul } from './frac';
import { simplify } from './simplify';
import { solveRelation } from './solve';

describe('fracciones', () => {
  it('reduce y mantiene el signo en el numerador', () => {
    expect(fracToString(frac(4, 6))).toBe('2/3');
    expect(fracToString(frac(2, -4))).toBe('-1/2');
    expect(fracToString(frac(6, 3))).toBe('2');
  });
  it('suma sin errores de coma flotante', () => {
    expect(fracToString(fAdd(frac(1, 10), frac(2, 10)))).toBe('3/10');
    expect(fracToString(fMul(frac(2, 3), frac(3, 2)))).toBe('1');
  });
  it('convierte decimales a fracción exacta', () => {
    expect(fracToString(frac(2.5))).toBe('5/2');
  });
});

describe('parser', () => {
  it('entiende multiplicación implícita', () => {
    expect(polyToString(toPoly(parseExpression('2x')))).toBe('2x');
    expect(polyToString(toPoly(parseExpression('3(x + 1)')))).toBe('3x + 3');
    expect(polyToString(toPoly(parseExpression('(x + 1)(x + 2)')))).toBe('x² + 3x + 2');
  });
  it('entiende potencias con ^ y con superíndice', () => {
    expect(polyToString(toPoly(parseExpression('x^2 + 1')))).toBe('x² + 1');
    expect(polyToString(toPoly(parseExpression('x² + 1')))).toBe('x² + 1');
  });
  it('respeta la precedencia', () => {
    expect(polyToString(toPoly(parseExpression('2 + 3*4')))).toBe('14');
    expect(polyToString(toPoly(parseExpression('(2 + 3)*4')))).toBe('20');
  });
  it('maneja el menos unario', () => {
    expect(polyToString(toPoly(parseExpression('-3x + 5')))).toBe('-3x + 5');
    expect(polyToString(toPoly(parseExpression('5 - (x - 2)')))).toBe('-x + 7');
  });
  it('conserva los paréntesis al imprimir el AST', () => {
    expect(nodeToString(parseExpression('2(x + 3)'))).toBe('2(x + 3)');
  });
  it('reporta errores legibles', () => {
    const r = tryParseAny('2x + ');
    expect(r.ok).toBe(false);
  });
  it('detecta ecuaciones y expresiones', () => {
    expect(parseAny('2x = 4').relation).toBeDefined();
    expect(parseAny('2x + 4').expression).toBeDefined();
  });
});

describe('simplificación', () => {
  it('reduce términos semejantes', () => {
    expect(simplify(parseExpression('3x + 5x - 2 + 7')).result).toBe('8x + 5');
  });
  it('aplica la distributiva', () => {
    expect(simplify(parseExpression('2(x + 3) - 4')).result).toBe('2x + 2');
  });
  it('genera un paso de agrupación con los grupos correctos', () => {
    const sol = simplify(parseExpression('3x + 5x - 2 + 7'));
    const g = sol.steps.find((s) => s.visual?.type === 'grouping');
    expect(g).toBeDefined();
    const groups = (g!.visual as any).groups;
    expect(groups[0].terms).toEqual(['3x', '5x']);
    expect(groups[0].sum).toBe('8x');
    expect(groups[1].sum).toBe('5');
  });
  it('desarrolla productos notables', () => {
    expect(simplify(parseExpression('(x + 3)^2')).result).toBe('x² + 6x + 9');
    expect(simplify(parseExpression('(x + 3)(x - 3)')).result).toBe('x² - 9');
  });
});

describe('ecuaciones', () => {
  const solveText = (s: string) => solveRelation(parseRelation(s)).result;

  it('resuelve las del enunciado', () => {
    expect(solveText('3x + 5 = 20')).toBe('x = 5');
    expect(solveText('x + 5 = 12')).toBe('x = 7');
    expect(solveText('3x = 18')).toBe('x = 6');
    expect(solveText('2x + 5 = 17')).toBe('x = 6');
    expect(solveText('3x - 4 = 2x + 8')).toBe('x = 12');
    expect(solveText('2(x + 3) = 14')).toBe('x = 4');
  });
  it('da resultados fraccionarios exactos', () => {
    expect(solveText('3x = 1')).toBe('x = 1/3');
    expect(solveText('2x + 1 = 0')).toBe('x = -1/2');
  });
  it('resuelve cuando la incógnita está a la derecha', () => {
    expect(solveText('20 = 3x + 5')).toBe('x = 5');
  });
  it('detecta identidades y contradicciones', () => {
    expect(solveRelation(parseRelation('x + 1 = x + 1')).kind).toBe('infinite');
    expect(solveRelation(parseRelation('x + 1 = x + 2')).kind).toBe('none');
  });
  it('arma la comprobación', () => {
    const sol = solveRelation(parseRelation('3x + 5 = 20'));
    expect(sol.check).toBeDefined();
    expect(sol.check!.at(-1)!.text).toContain('✓');
  });
  it('muestra el renglón de la operación en ambos lados', () => {
    const sol = solveRelation(parseRelation('3x + 5 = 20'));
    const step = sol.steps.find((s) => s.operation?.includes('- 5'));
    expect(step?.operation).toBe('3x + 5 - 5 = 20 - 5');
  });
});

describe('inecuaciones', () => {
  it('resuelve una inecuación simple', () => {
    expect(solveRelation(parseRelation('2x + 1 > 7')).result).toBe('x > 3');
  });
  it('da vuelta el signo al dividir por un negativo', () => {
    expect(solveRelation(parseRelation('-2x > 6')).result).toBe('x < -3');
  });
  it('da vuelta el signo al invertir los lados', () => {
    expect(solveRelation(parseRelation('7 < x')).result).toBe('x > 7');
  });
});

describe('equivalencia de polinomios', () => {
  it('reconoce expresiones equivalentes escritas distinto', () => {
    expect(polyEqual(toPoly(parseExpression('2(x+3)')), toPoly(parseExpression('2x + 6')))).toBe(true);
    expect(polyEqual(toPoly(parseExpression('2x + 6')), toPoly(parseExpression('2x + 5')))).toBe(false);
  });
});
