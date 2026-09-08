/**
 * Despachador de visualizaciones.
 *
 * Cada paso del motor puede traer un `visual`. Este componente decide qué dibujar,
 * así que los módulos de la app no tienen que saber nada sobre tipos de visualización:
 * simplemente renderizan <StepVisualView visual={step.visual} />.
 */

import type { GroupingGroup, StepVisual } from '../../engine/types';
import { BalanceScale } from './BalanceScale';
import { NumberLine } from './NumberLine';
import { CartesianPlane } from './CartesianPlane';

export function GroupingView({ groups, caption }: { groups: GroupingGroup[]; caption?: string }) {
  return (
    <figure className="animate-fade-up">
      <div className="flex flex-wrap gap-3">
        {groups.map((g) => (
          <div key={g.key || 'const'} className="min-w-[150px] flex-1 rounded-lg border border-ink-800 bg-ink-950/60 p-3">
            <p className="mb-2 text-[13px] uppercase tracking-wider text-ink-500">{g.label}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {g.terms.map((t, i) => (
                <span
                  key={i}
                  className={`rounded-md px-2 py-1 font-mono text-[15.5px] ${
                    g.key ? 'bg-brand-900/50 text-brand-200' : 'bg-accent-500/15 text-accent-400'
                  }`}
                >
                  {t}
                </span>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2 border-t border-ink-800 pt-2">
              <span className="text-ink-600">=</span>
              <span className="font-mono text-[17.5px] font-semibold text-ink-50">{g.sum}</span>
            </div>
          </div>
        ))}
      </div>
      {caption && <figcaption className="mt-2 text-[13.5px] text-ink-400">{caption}</figcaption>}
    </figure>
  );
}

export function AreaModel({
  width,
  height,
  cells,
  caption,
}: {
  width: string[];
  height: string[];
  cells: string[][];
  caption?: string;
}) {
  return (
    <figure className="animate-fade-up">
      <div className="inline-block">
        <div className="flex">
          <div className="w-14" />
          {width.map((w, i) => (
            <div key={i} className="w-20 pb-1 text-center font-mono text-[15.5px] text-brand-300">
              {w}
            </div>
          ))}
        </div>
        {height.map((h, r) => (
          <div key={r} className="flex items-stretch">
            <div className="flex w-14 items-center justify-end pr-2 font-mono text-[15.5px] text-brand-300">{h}</div>
            {cells[r]?.map((c, i) => (
              <div
                key={i}
                className={`flex h-16 w-20 items-center justify-center border border-ink-700 font-mono text-[15.5px] ${
                  r === 0 && i === 0
                    ? 'bg-brand-900/50 text-brand-100'
                    : r === height.length - 1 && i === width.length - 1
                    ? 'bg-accent-500/15 text-accent-300'
                    : 'bg-ink-900/70 text-ink-200'
                }`}
              >
                {c}
              </div>
            ))}
          </div>
        ))}
      </div>
      {caption && <figcaption className="mt-2 max-w-lg text-[13.5px] text-ink-400">{caption}</figcaption>}
    </figure>
  );
}

export function StepVisualView({ visual }: { visual?: StepVisual }) {
  if (!visual) return null;

  switch (visual.type) {
    case 'balance':
      return <BalanceScale left={visual.left} right={visual.right} caption={visual.caption} />;

    case 'grouping':
      return <GroupingView groups={visual.groups} caption={visual.caption} />;

    case 'numberline':
      return <NumberLine from={visual.from} to={visual.to} marks={visual.marks} caption={visual.caption} />;

    case 'area':
      return <AreaModel width={visual.width} height={visual.height} cells={visual.cells} caption={visual.caption} />;

    case 'lines': {
      const xs = visual.point ? [visual.point.x] : [];
      const ys = visual.point ? [visual.point.y] : [];
      const span = Math.max(10, ...xs.map((v) => Math.abs(v) + 3), ...ys.map((v) => Math.abs(v) + 3));
      const lim = Math.ceil(span);
      return (
        <CartesianPlane
          lines={visual.lines}
          points={
            visual.point
              ? [{ x: visual.point.x, y: visual.point.y, label: `(${visual.point.x}, ${visual.point.y})` }]
              : []
          }
          xMin={-lim}
          xMax={lim}
          yMin={-lim}
          yMax={lim}
          caption={visual.caption}
          height={340}
        />
      );
    }
  }
}
