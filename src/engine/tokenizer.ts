/**
 * Tokenizador: convierte el texto que escribe el estudiante en una lista de piezas.
 *
 * Acepta escritura "natural de cuaderno":
 *   2x + 5 = 15        multiplicación implícita
 *   3(x + 1)           paréntesis pegado
 *   x²  x^2            superíndices unicode o acento circunflejo
 *   4 · x   4 × x      distintos símbolos de multiplicación
 *   ≤ ≥ <= >=          desigualdades
 */

export type TokenType = 'num' | 'ident' | 'op' | 'lparen' | 'rparen' | 'rel' | 'eof';

export interface Token {
  type: TokenType;
  value: string;
  /** posición en el texto original, para señalar dónde está el error */
  pos: number;
}

const SUPERSCRIPTS: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
};

export class TokenizeError extends Error {
  constructor(message: string, public pos: number) {
    super(message);
    this.name = 'TokenizeError';
  }
}

/** Normaliza símbolos "humanos" a los que entiende el parser. */
export function normalizeInput(src: string): string {
  return src
    .replace(/[·×∙*]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/[,]/g, '.') // coma decimal -> punto
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(input: string): Token[] {
  const src = normalizeInput(input);
  const tokens: Token[] = [];
  let i = 0;

  while (i < src.length) {
    const c = src[i]!;

    if (c === ' ') {
      i++;
      continue;
    }

    // Números (con decimales)
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      const start = i;
      while (i < src.length && /[0-9.]/.test(src[i]!)) i++;
      const value = src.slice(start, i);
      if ((value.match(/\./g) ?? []).length > 1) {
        throw new TokenizeError(`El número "${value}" tiene más de un punto decimal.`, start);
      }
      tokens.push({ type: 'num', value, pos: start });
      continue;
    }

    // Superíndices unicode: x² -> x ^ 2
    if (SUPERSCRIPTS[c]) {
      const start = i;
      let digits = '';
      while (i < src.length && SUPERSCRIPTS[src[i]!]) {
        digits += SUPERSCRIPTS[src[i]!];
        i++;
      }
      tokens.push({ type: 'op', value: '^', pos: start });
      tokens.push({ type: 'num', value: digits, pos: start });
      continue;
    }

    // Identificadores (variables). Aceptamos letras latinas y griegas comunes.
    if (/[a-zA-Zα-ωΑ-Ω]/.test(c)) {
      const start = i;
      // Cada letra es una variable distinta: "xy" = x·y, no una variable llamada "xy".
      // Eso es lo que espera un estudiante de álgebra.
      i++;
      tokens.push({ type: 'ident', value: src[start]!, pos: start });
      continue;
    }

    if (c === '(') {
      tokens.push({ type: 'lparen', value: '(', pos: i });
      i++;
      continue;
    }
    if (c === ')') {
      tokens.push({ type: 'rparen', value: ')', pos: i });
      i++;
      continue;
    }

    // Relaciones
    if (c === '<' || c === '>') {
      if (src[i + 1] === '=') {
        tokens.push({ type: 'rel', value: c + '=', pos: i });
        i += 2;
      } else {
        tokens.push({ type: 'rel', value: c, pos: i });
        i++;
      }
      continue;
    }
    if (c === '=') {
      tokens.push({ type: 'rel', value: '=', pos: i });
      i++;
      continue;
    }

    if ('+-*/^'.includes(c)) {
      tokens.push({ type: 'op', value: c, pos: i });
      i++;
      continue;
    }

    throw new TokenizeError(`No entiendo el símbolo "${c}".`, i);
  }

  tokens.push({ type: 'eof', value: '', pos: src.length });
  return tokens;
}
