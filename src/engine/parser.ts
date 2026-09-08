/**
 * Parser descendente recursivo.
 *
 * Gramática (de menor a mayor precedencia):
 *
 *   relation := expr [ ('='|'<'|'>'|'<='|'>=') expr ]
 *   expr     := term ( ('+' | '-') term )*
 *   term     := unary ( ('*' | '/' | <implícito>) unary )*
 *   unary    := ('-' | '+') unary | power
 *   power    := primary ( '^' <entero> )?
 *   primary  := num | ident | '(' expr ')'
 *
 * La multiplicación implícita ("2x", "3(x+1)", "x(x+2)") se resuelve en `term`:
 * si después de un factor viene algo que puede empezar otro factor, es un producto.
 */

import { frac } from './frac';
import type { Node, Relation, RelOp } from './ast';
import { add, div, mul, neg, num, pow, variable } from './ast';
import { tokenize, TokenizeError, type Token } from './tokenizer';

export class ParseError extends Error {
  constructor(message: string, public pos: number) {
    super(message);
    this.name = 'ParseError';
  }
}

class Parser {
  private i = 0;
  constructor(private tokens: Token[]) {}

  private peek(): Token {
    return this.tokens[this.i]!;
  }
  private next(): Token {
    return this.tokens[this.i++]!;
  }
  private at(type: Token['type'], value?: string): boolean {
    const t = this.peek();
    return t.type === type && (value === undefined || t.value === value);
  }

  parseRelation(): Relation {
    const left = this.parseExpr();
    if (this.at('rel')) {
      const op = this.next().value as RelOp;
      const right = this.parseExpr();
      this.expectEnd();
      return { left, right, op };
    }
    this.expectEnd();
    // Sin signo relacional lo tratamos como "expresión = 0" no; devolvemos la
    // expresión sola marcada con '=' contra sí misma sería confuso.
    // Quien llama debe usar parseExpression() si espera una expresión.
    throw new ParseError('Esto es una expresión, no una ecuación: le falta el signo "=".', this.peek().pos);
  }

  parseExpressionOnly(): Node {
    const e = this.parseExpr();
    this.expectEnd();
    return e;
  }

  /** Devuelve una relación si hay signo, o la expresión suelta si no lo hay. */
  parseAny(): { relation?: Relation; expression?: Node } {
    const left = this.parseExpr();
    if (this.at('rel')) {
      const op = this.next().value as RelOp;
      const right = this.parseExpr();
      this.expectEnd();
      return { relation: { left, right, op } };
    }
    this.expectEnd();
    return { expression: left };
  }

  private expectEnd() {
    if (!this.at('eof')) {
      const t = this.peek();
      if (t.type === 'rel') {
        throw new ParseError('Hay más de un signo "=" en la misma línea.', t.pos);
      }
      throw new ParseError(`Sobra "${t.value}" al final.`, t.pos);
    }
  }

  private parseExpr(): Node {
    const terms: Node[] = [this.parseTerm()];
    while (this.at('op', '+') || this.at('op', '-')) {
      const op = this.next().value;
      const t = this.parseTerm();
      terms.push(op === '-' ? neg(t) : t);
    }
    return add(...terms);
  }

  private parseTerm(): Node {
    let left = this.parseUnary();
    for (;;) {
      if (this.at('op', '*')) {
        this.next();
        left = mul(left, this.parseUnary());
      } else if (this.at('op', '/')) {
        this.next();
        left = div(left, this.parseUnary());
      } else if (this.startsFactor()) {
        // multiplicación implícita: 2x, 3(x+1), x(x+2), (x+1)(x+2)
        left = mul(left, this.parseUnary());
      } else {
        return left;
      }
    }
  }

  private startsFactor(): boolean {
    const t = this.peek();
    return t.type === 'num' || t.type === 'ident' || t.type === 'lparen';
  }

  private parseUnary(): Node {
    if (this.at('op', '-')) {
      this.next();
      return neg(this.parseUnary());
    }
    if (this.at('op', '+')) {
      this.next();
      return this.parseUnary();
    }
    return this.parsePower();
  }

  private parsePower(): Node {
    const base = this.parsePrimary();
    if (this.at('op', '^')) {
      const caret = this.next();
      const t = this.peek();
      let sign = 1;
      if (this.at('op', '-')) {
        this.next();
        sign = -1;
      }
      if (!this.at('num')) {
        throw new ParseError('Después de "^" tiene que venir un número entero.', caret.pos);
      }
      const e = Number(this.next().value) * sign;
      if (!Number.isInteger(e) || e < 0) {
        throw new ParseError(
          'Por ahora Álgebra Lab trabaja con exponentes enteros positivos (x², x³…).',
          t.pos,
        );
      }
      return pow(base, e);
    }
    return base;
  }

  private parsePrimary(): Node {
    const t = this.peek();
    if (t.type === 'num') {
      this.next();
      return num(frac(Number(t.value)));
    }
    if (t.type === 'ident') {
      this.next();
      return variable(t.value);
    }
    if (t.type === 'lparen') {
      this.next();
      const inner = this.parseExpr();
      if (!this.at('rparen')) {
        throw new ParseError('Falta cerrar un paréntesis ")".', this.peek().pos);
      }
      this.next();
      return inner;
    }
    if (t.type === 'rparen') {
      throw new ParseError('Hay un paréntesis ")" que no abriste.', t.pos);
    }
    if (t.type === 'op') {
      throw new ParseError(`El operador "${t.value}" está suelto, le falta un número o una variable.`, t.pos);
    }
    throw new ParseError('La expresión termina antes de tiempo.', t.pos);
  }
}

function build(input: string): Parser {
  if (!input.trim()) throw new ParseError('Escribí algo primero.', 0);
  try {
    return new Parser(tokenize(input));
  } catch (e) {
    if (e instanceof TokenizeError) throw new ParseError(e.message, e.pos);
    throw e;
  }
}

/** Parsea una ecuación o inecuación. Lanza ParseError si no hay signo relacional. */
export function parseRelation(input: string): Relation {
  return build(input).parseRelation();
}

/** Parsea una expresión suelta (sin "="). */
export function parseExpression(input: string): Node {
  return build(input).parseExpressionOnly();
}

/** Parsea lo que venga: ecuación o expresión. */
export function parseAny(input: string): { relation?: Relation; expression?: Node } {
  return build(input).parseAny();
}

/** Versión que no lanza: útil para validar mientras el usuario tipea. */
export function tryParseAny(
  input: string,
): { ok: true; relation?: Relation; expression?: Node } | { ok: false; error: string; pos: number } {
  try {
    return { ok: true, ...parseAny(input) };
  } catch (e) {
    if (e instanceof ParseError) return { ok: false, error: e.message, pos: e.pos };
    return { ok: false, error: e instanceof Error ? e.message : 'Error desconocido', pos: 0 };
  }
}
