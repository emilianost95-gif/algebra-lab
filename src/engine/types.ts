/**
 * Tipos compartidos por todo el motor.
 *
 * Un `Step` no es solo "la línea siguiente": lleva encima toda la carga pedagógica.
 * Es la estructura que hace posible el modo Explícame, el modo Inténtalo tú y las
 * visualizaciones, sin que la interfaz tenga que saber nada de álgebra.
 */

export interface GroupingGroup {
  /** clave canónica: "x", "x^2", "" para las constantes */
  key: string;
  /** etiqueta legible: "términos en x", "números sueltos" */
  label: string;
  /** cada término tal como aparece: ["3x", "5x"] */
  terms: string[];
  /** resultado de sumarlos: "8x" */
  sum: string;
  sumLatex: string;
}

export interface BalanceSide {
  /** cuántas "cajitas x" hay de este lado */
  xCount: number;
  /** cuántas "fichas 1" hay de este lado */
  units: number;
  /** fichas que se están tachando en este paso (animación de "quitar lo mismo") */
  removedUnits?: number;
  removedX?: number;
}

export interface NumberLineMark {
  value: number;
  label: string;
  color?: 'brand' | 'accent' | 'muted' | 'good';
}

export type StepVisual =
  | { type: 'balance'; left: BalanceSide; right: BalanceSide; caption: string }
  | { type: 'grouping'; groups: GroupingGroup[]; caption: string }
  | { type: 'numberline'; from: number; to: number; marks: NumberLineMark[]; caption: string }
  | { type: 'area'; width: string[]; height: string[]; cells: string[][]; caption: string }
  | { type: 'lines'; lines: { label: string; m: number; b: number }[]; point?: { x: number; y: number }; caption: string };

export interface StepChoice {
  id: string;
  label: string;
  correct: boolean;
  /** Qué contarle al estudiante si elige esta opción. Nunca un simple "incorrecto". */
  feedback: string;
}

export interface StepQuestion {
  prompt: string;
  choices: StepChoice[];
}

export interface Step {
  /** número de paso, empezando en 1 */
  n: number;
  title: string;
  /** nombre de la regla matemática aplicada */
  rule: string;
  /** línea intermedia que muestra la operación en ambos lados, si corresponde */
  operation?: string;
  operationLatex?: string;
  /** estado de la expresión al terminar el paso */
  text: string;
  latex: string;
  /** explicación normal, la que se ve siempre */
  explain: string;
  /** modo EXPLÍCAME: por qué está permitido hacer esto */
  why: string;
  /** pista para el modo paso a paso, antes de revelar */
  hint: string;
  question?: StepQuestion;
  visual?: StepVisual;
}

export interface CheckLine {
  text: string;
  latex: string;
  note?: string;
}

export type SolutionKind =
  | 'unique'      // x = 5
  | 'interval'    // x > 3
  | 'infinite'    // 0 = 0, se cumple siempre
  | 'none'        // 0 = 5, nunca se cumple
  | 'expression'  // simplificación, no hay "solución"
  | 'system'
  | 'factored';

export interface Solution {
  /** enunciado original, normalizado */
  input: string;
  inputLatex: string;
  steps: Step[];
  kind: SolutionKind;
  /** resultado final en texto: "x = 5" */
  result: string;
  resultLatex: string;
  /** interpretación en lenguaje humano */
  interpretation: string;
  check?: CheckLine[];
  /** valor numérico de la solución, si existe (para graficar) */
  numericValue?: number;
  /** avisos no fatales */
  warnings?: string[];
}

export class AlgebraError extends Error {
  constructor(message: string, public suggestion?: string) {
    super(message);
    this.name = 'AlgebraError';
  }
}
