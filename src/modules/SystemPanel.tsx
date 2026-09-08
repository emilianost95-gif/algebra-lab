/** Sistemas 2×2: resolución por reducción + interpretación gráfica. */

import { useMemo, useState } from 'react';
import { MathInput } from '../components/math/MathInput';
import { StepPlayer } from '../components/math/StepPlayer';
import { Callout, Card, EmptyState } from '../components/ui';
import { CartesianPlane } from '../components/viz/CartesianPlane';
import { parseAny } from '../engine/parser';
import { relationToLine, solveSystem } from '../engine/systems';
import { AlgebraError } from '../engine/types';

export function SystemPanel({ topicId }: { topicId?: string }) {
  const [eq1, setEq1] = useState('x + y = 10');
  const [eq2, setEq2] = useState('x - y = 2');
  const [submitted, setSubmitted] = useState<[string, string] | null>(['x + y = 10', 'x - y = 2']);

  const { solution, error, lines } = useMemo(() => {
    if (!submitted) return { solution: null, error: null, lines: [] };
    try {
      const p1 = parseAny(submitted[0]);
      const p2 = parseAny(submitted[1]);
      if (!p1.relation || !p2.relation) {
        return { solution: null, error: { message: 'Las dos líneas tienen que ser ecuaciones con signo "=".' }, lines: [] };
      }
      const sol = solveSystem(p1.relation, p2.relation);
      const l1 = relationToLine(p1.relation);
      const l2 = relationToLine(p2.relation);
      return {
        solution: sol,
        error: null,
        lines: [
          { line: l1, label: `(1) ${submitted[0]}` },
          { line: l2, label: `(2) ${submitted[1]}` },
        ],
      };
    } catch (e) {
      if (e instanceof AlgebraError) return { solution: null, error: { message: e.message, suggestion: e.suggestion }, lines: [] };
      return { solution: null, error: { message: e instanceof Error ? e.message : 'Error' }, lines: [] };
    }
  }, [submitted]);

  const point = useMemo(() => {
    if (!solution || solution.kind !== 'system') return undefined;
    const m = solution.result.match(/x = (-?[\d./]+), y = (-?[\d./]+)/);
    if (!m) return undefined;
    const toNum = (s: string) => (s.includes('/') ? Number(s.split('/')[0]) / Number(s.split('/')[1]) : Number(s));
    return { x: toNum(m[1]!), y: toNum(m[2]!) };
  }, [solution]);

  const lim = useMemo(() => {
    const vals = [point?.x ?? 0, point?.y ?? 0].map(Math.abs);
    return Math.max(10, Math.ceil(Math.max(...vals) + 4));
  }, [point]);

  return (
    <Card title="Sistema de dos ecuaciones" subtitle="Resolución por reducción, y las dos rectas cruzándose." icon="⋔">
      <div className="grid gap-3 sm:grid-cols-2">
        <MathInput value={eq1} onChange={setEq1} label="Ecuación (1)" showPalette={false} />
        <MathInput value={eq2} onChange={setEq2} label="Ecuación (2)" showPalette={false} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn-primary" onClick={() => setSubmitted([eq1, eq2])}>
          Resolver sistema
        </button>
        <button
          className="btn-ghost"
          onClick={() => { setEq1('2x + 3y = 12'); setEq2('x - y = 1'); setSubmitted(['2x + 3y = 12', 'x - y = 1']); }}
        >
          Otro ejemplo
        </button>
        <button
          className="btn-ghost"
          onClick={() => { setEq1('x + y = 1'); setEq2('2x + 2y = 5'); setSubmitted(['x + y = 1', '2x + 2y = 5']); }}
        >
          Ver rectas paralelas
        </button>
      </div>

      <div className="mt-5 space-y-4">
        {error && <Callout tone="warn" title={error.message}>{'suggestion' in error ? error.suggestion : null}</Callout>}
        {!solution && !error && <EmptyState icon="⋔" title="Cargá las dos ecuaciones" />}

        {lines.length === 2 && lines.every((l) => l.line) && (
          <div className="rounded-lg border border-ink-800 bg-ink-950/40 p-3">
            <CartesianPlane
              lines={lines
                .filter((l) => l.line && l.line.vertical === undefined)
                .map((l) => ({ label: l.label, m: l.line!.m, b: l.line!.b }))}
              verticals={lines.filter((l) => l.line?.vertical !== undefined).map((l) => ({ x: l.line!.vertical! }))}
              points={point ? [{ x: point.x, y: point.y, label: `(${point.x}, ${point.y})` }] : []}
              xMin={-lim}
              xMax={lim}
              yMin={-lim}
              yMax={lim}
              caption={
                point
                  ? 'El punto donde se cruzan es la solución: es el único que está en las dos rectas a la vez.'
                  : 'Si las rectas no se cruzan dentro del gráfico, o son paralelas, el sistema no tiene solución única.'
              }
            />
          </div>
        )}

        {solution && <StepPlayer solution={solution} topicId={topicId} />}
      </div>
    </Card>
  );
}
