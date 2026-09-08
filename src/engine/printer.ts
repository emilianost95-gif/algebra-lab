/**
 * Impresión del AST **respetando los paréntesis originales**.
 *
 * `polyToString` (en poly.ts) imprime la forma ya canónica. Este módulo, en cambio,
 * imprime la expresión como está escrita: eso permite mostrar el "antes" de aplicar
 * la distributiva, que es justo el paso que queremos que el estudiante vea.
 */

import type { Node, Relation, RelOp } from './ast';
import { fracToLatex, fracToString, isNeg } from './frac';

/** Precedencia: más chico = se ata más fuerte. */
function prec(n: Node): number {
  switch (n.kind) {
    case 'num':
    case 'var':
      return 0;
    case 'pow':
      return 1;
    case 'neg':
      return 2;
    case 'mul':
    case 'div':
      return 3;
    case 'add':
      return 4;
  }
}

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const toSup = (e: number) => String(e).split('').map((d) => SUP[Number(d)] ?? d).join('');

interface Style {
  latex: boolean;
}

function wrap(child: Node, parentPrec: number, s: Style): string {
  const txt = print(child, s);
  const needs = prec(child) > parentPrec;
  if (!needs) return txt;
  return s.latex ? `\\left(${txt}\\right)` : `(${txt})`;
}

function print(n: Node, s: Style): string {
  switch (n.kind) {
    case 'num':
      return s.latex ? fracToLatex(n.value) : fracToString(n.value);

    case 'var':
      return n.name;

    case 'neg': {
      const inner = wrap(n.arg, prec(n), s);
      return `-${inner}`;
    }

    case 'pow': {
      const base = wrap(n.base, prec(n), s);
      return s.latex ? `${base}^{${n.exp}}` : `${base}${toSup(n.exp)}`;
    }

    case 'div': {
      if (s.latex) return `\\frac{${print(n.num, s)}}{${print(n.den, s)}}`;
      return `${wrap(n.num, prec(n), s)}/${wrap(n.den, prec(n) - 1, s)}`;
    }

    case 'mul': {
      const parts = n.factors.map((f) => wrap(f, prec(n), s));
      let out = '';
      n.factors.forEach((f, i) => {
        if (i > 0) {
          const prevIsNumber = n.factors[i - 1]!.kind === 'num';
          const currIsNumber = f.kind === 'num';
          // 2x, 3(x+1), x(x+2) van pegados; 2·3 necesita el punto para no leerse "23".
          const needsDot = prevIsNumber && currIsNumber;
          out += needsDot ? (s.latex ? ' \\cdot ' : '·') : '';
        }
        out += parts[i];
      });
      return out;
    }

    case 'add': {
      let out = '';
      n.terms.forEach((t, i) => {
        let term = t;
        let sign = '+';
        if (term.kind === 'neg') {
          sign = '-';
          term = term.arg;
        } else if (term.kind === 'num' && isNeg(term.value)) {
          sign = '-';
          term = { kind: 'num', value: { n: -term.value.n, d: term.value.d } };
        }
        if (i === 0) out += sign === '-' ? '-' : '';
        else out += sign === '-' ? ' - ' : ' + ';
        out += wrap(term, prec(n), s);
      });
      return out;
    }
  }
}

export const nodeToString = (n: Node): string => print(n, { latex: false });
export const nodeToLatex = (n: Node): string => print(n, { latex: true });

export const REL_TEXT: Record<RelOp, string> = {
  '=': '=',
  '<': '<',
  '>': '>',
  '<=': '≤',
  '>=': '≥',
};

export const REL_LATEX: Record<RelOp, string> = {
  '=': '=',
  '<': '<',
  '>': '>',
  '<=': '\\le',
  '>=': '\\ge',
};

export const relationToString = (r: Relation): string =>
  `${nodeToString(r.left)} ${REL_TEXT[r.op]} ${nodeToString(r.right)}`;

export const relationToLatex = (r: Relation): string =>
  `${nodeToLatex(r.left)} ${REL_LATEX[r.op]} ${nodeToLatex(r.right)}`;

/** Da vuelta el sentido de una desigualdad (al multiplicar o dividir por un negativo). */
export function flipOp(op: RelOp): RelOp {
  switch (op) {
    case '<': return '>';
    case '>': return '<';
    case '<=': return '>=';
    case '>=': return '<=';
    case '=': return '=';
  }
}
