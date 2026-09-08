/** Factorización con modelo de área. */

import { useMemo, useState } from 'react';
import { MathInput } from '../components/math/MathInput';
import { StepPlayer } from '../components/math/StepPlayer';
import { Callout, Card, EmptyState } from '../components/ui';
import { parseAny } from '../engine/parser';
import { factor } from '../engine/factor';
import { AlgebraError } from '../engine/types';

export function FactorPanel({ topicId, initial = 'x^2 + 5x + 6' }: { topicId?: string; initial?: string }) {
  const [input, setInput] = useState(initial);
  const [submitted, setSubmitted] = useState(initial);

  const { solution, error } = useMemo(() => {
    if (!submitted.trim()) return { solution: null, error: null };
    try {
      const parsed = parseAny(submitted);
      const node = parsed.expression ?? parsed.relation?.left;
      if (!node) return { solution: null, error: { message: 'Escribí una expresión para factorizar.' } };
      return { solution: factor(node), error: null };
    } catch (e) {
      if (e instanceof AlgebraError) return { solution: null, error: { message: e.message, suggestion: e.suggestion } };
      return { solution: null, error: { message: e instanceof Error ? e.message : 'Error' } };
    }
  }, [submitted]);

  return (
    <Card
      title="Factorizador"
      subtitle="El camino inverso de la distributiva, con el rectángulo que muestra de dónde salen los números."
      icon="⊗"
    >
      <MathInput
        value={input}
        onChange={setInput}
        onSubmit={() => setSubmitted(input)}
        examples={['x^2 + 5x + 6', 'x^2 - x - 6', '4x^2 - 9', '6x + 9', 'x^2 - 8x + 16']}
        label="Expresión a factorizar"
        placeholder="Por ejemplo: x^2 + 5x + 6"
      />

      <div className="mt-5 space-y-4">
        {error && <Callout tone="warn" title={error.message}>{'suggestion' in error ? error.suggestion : null}</Callout>}
        {!solution && !error && <EmptyState icon="⊗" title="Escribí un trinomio o un binomio" />}
        {solution && <StepPlayer solution={solution} topicId={topicId} />}
        {solution && (
          <Callout tone="idea" title="Cómo comprobar que factorizaste bien">
            Desarrollá el producto que te dio con la distributiva. Si volvés exactamente a la expresión original, está
            bien. Es una comprobación infalible y toma treinta segundos.
          </Callout>
        )}
      </div>
    </Card>
  );
}
