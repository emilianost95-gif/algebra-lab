/** Resolutor paso a paso de ecuaciones e inecuaciones. */

import { useMemo, useState } from 'react';
import { MathInput } from '../components/math/MathInput';
import { StepPlayer } from '../components/math/StepPlayer';
import { Callout, Card, EmptyState } from '../components/ui';
import { NumberLine, regionForInequality } from '../components/viz/NumberLine';
import { parseAny } from '../engine/parser';
import { solveRelation } from '../engine/solve';
import { AlgebraError, type Solution } from '../engine/types';

export function SolverPanel({
  topicId,
  examples = ['3x + 5 = 20', '3x - 4 = 2x + 8', '2(x + 3) = 14'],
  initial = '',
  title = 'Resolutor paso a paso',
}: {
  topicId?: string;
  examples?: string[];
  initial?: string;
  title?: string;
}) {
  const [input, setInput] = useState(initial);
  const [submitted, setSubmitted] = useState(initial);

  const { solution, error } = useMemo(() => {
    if (!submitted.trim()) return { solution: null, error: null };
    try {
      const parsed = parseAny(submitted);
      if (!parsed.relation) {
        return {
          solution: null,
          error: {
            message: 'Eso es una expresión, no una ecuación: le falta el signo "=".',
            suggestion: 'Para simplificar una expresión usá el Simplificador. Acá probá algo como 3x + 5 = 20.',
          },
        };
      }
      return { solution: solveRelation(parsed.relation), error: null };
    } catch (e) {
      if (e instanceof AlgebraError) return { solution: null, error: { message: e.message, suggestion: e.suggestion } };
      return {
        solution: null,
        error: { message: e instanceof Error ? e.message : 'No pude resolver eso.', suggestion: undefined },
      };
    }
  }, [submitted]);

  return (
    <Card title={title} subtitle="Escribí una ecuación y mirá cada transformación, con su porqué." icon="⚖">
      <MathInput
        value={input}
        onChange={setInput}
        onSubmit={() => setSubmitted(input)}
        examples={examples}
        label="Ecuación o inecuación"
      />

      <div className="mt-5">
        {error && (
          <Callout tone="warn" title={error.message}>
            {error.suggestion}
          </Callout>
        )}

        {!solution && !error && (
          <EmptyState icon="⚖" title="Escribí una ecuación y tocá Resolver">
            Te voy a mostrar cada paso por separado, con la operación aplicada a los dos lados y la explicación de por qué
            está permitida.
          </EmptyState>
        )}

        {solution && (
          <div className="space-y-4">
            <StepPlayer solution={solution} topicId={topicId} />
            <InequalityRegion solution={solution} />
          </div>
        )}
      </div>
    </Card>
  );
}

/** Para inecuaciones, dibuja el conjunto solución sobre la recta. */
function InequalityRegion({ solution }: { solution: Solution }) {
  if (solution.kind !== 'interval' || solution.numericValue === undefined) return null;
  const m = solution.result.match(/([<>]=?)/);
  if (!m) return null;
  const op = m[1]!;
  const v = solution.numericValue;
  const from = Math.floor(v) - 6;
  const to = Math.ceil(v) + 6;

  return (
    <Card title="Conjunto solución en la recta" icon="↔">
      <NumberLine
        from={from}
        to={to}
        region={regionForInequality(op, v, from, to)}
        marks={[{ value: v, label: String(v), color: 'accent' }]}
        caption={`Todo el tramo sombreado cumple ${solution.result}. El punto ${
          op.includes('=') ? 'lleno indica que el extremo SÍ está incluido' : 'hueco indica que el extremo NO está incluido'
        }.`}
      />
    </Card>
  );
}
