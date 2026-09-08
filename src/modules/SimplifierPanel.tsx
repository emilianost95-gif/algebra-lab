/** Simplificador: reducción de términos semejantes y distributiva, con agrupación visual. */

import { useMemo, useState } from 'react';
import { MathInput } from '../components/math/MathInput';
import { StepPlayer } from '../components/math/StepPlayer';
import { Callout, Card, EmptyState } from '../components/ui';
import { parseAny } from '../engine/parser';
import { safeSimplify } from '../engine/simplify';
import { AlgebraError } from '../engine/types';
import { identifyNotableProduct } from '../engine/factor';
import { toPoly } from '../engine/poly';

export function SimplifierPanel({
  topicId,
  examples = ['3x + 5x - 2 + 7', '2(x + 3) - 4', '4a - 2b + 3a + 5b'],
  initial = '',
}: {
  topicId?: string;
  examples?: string[];
  initial?: string;
}) {
  const [input, setInput] = useState(initial);
  const [submitted, setSubmitted] = useState(initial);

  const { solution, error, notable } = useMemo(() => {
    if (!submitted.trim()) return { solution: null, error: null, notable: null };
    try {
      const parsed = parseAny(submitted);
      const node = parsed.expression ?? parsed.relation?.left;
      if (!node) return { solution: null, error: { message: 'Escribí una expresión.' }, notable: null };
      const sol = safeSimplify(node);
      const nota = identifyNotableProduct(toPoly(node));
      return { solution: sol, error: null, notable: nota };
    } catch (e) {
      if (e instanceof AlgebraError) return { solution: null, error: { message: e.message, suggestion: e.suggestion }, notable: null };
      return { solution: null, error: { message: e instanceof Error ? e.message : 'Error' }, notable: null };
    }
  }, [submitted]);

  return (
    <Card
      title="Simplificador"
      subtitle="Reduce términos semejantes y aplica la distributiva, mostrando cómo se agrupan."
      icon="⊕"
    >
      <MathInput
        value={input}
        onChange={setInput}
        onSubmit={() => setSubmitted(input)}
        examples={examples}
        label="Expresión (sin signo =)"
        placeholder="Por ejemplo: 3x + 5x - 2 + 7"
      />

      <div className="mt-5 space-y-4">
        {error && (
          <Callout tone="warn" title={error.message}>
            {'suggestion' in error ? error.suggestion : null}
          </Callout>
        )}

        {!solution && !error && (
          <EmptyState icon="⊕" title="Escribí una expresión">
            Vas a ver cómo se agrupan los términos semejantes en columnas, y por qué 3x y 5 no se pueden juntar.
          </EmptyState>
        )}

        {notable && <Callout tone="idea" title="Esto es un producto notable">{notable}</Callout>}

        {solution && <StepPlayer solution={solution} topicId={topicId} />}
      </div>
    </Card>
  );
}
