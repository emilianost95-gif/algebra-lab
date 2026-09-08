/**
 * La balanza: la metáfora central de toda la app.
 *
 * Cada "x" es una caja azul de peso desconocido; cada unidad es una ficha ámbar de peso 1.
 * Los dos platillos siempre pesan lo mismo porque eso es lo que significa el signo "=".
 * Cuando un paso quita fichas, se muestran tachadas de los dos lados a la vez.
 */

import type { BalanceSide } from '../../engine/types';

function Token({ kind, negative, faded }: { kind: 'x' | 'unit'; negative?: boolean; faded?: boolean }) {
  const base = 'flex items-center justify-center rounded font-mono font-semibold transition-all';
  if (kind === 'x') {
    return (
      <span
        className={`${base} h-9 w-9 text-[15.5px] ${
          negative
            ? 'border-2 border-dashed border-rose-500/80 bg-rose-950/40 text-rose-300'
            : 'bg-brand-600 text-white shadow-sm shadow-brand-900/50'
        } ${faded ? 'opacity-30 line-through' : ''}`}
        title={negative ? 'una x negativa' : 'una caja de peso x'}
      >
        {negative ? '-x' : 'x'}
      </span>
    );
  }
  return (
    <span
      className={`${base} h-6 w-6 text-[12px] ${
        negative
          ? 'border-2 border-dashed border-rose-500/80 bg-rose-950/40 text-rose-300'
          : 'bg-accent-500 text-ink-950'
      } ${faded ? 'opacity-30 line-through' : ''}`}
      title={negative ? 'una unidad negativa' : 'una unidad'}
    >
      {negative ? '-1' : '1'}
    </span>
  );
}

function Pan({ side, label }: { side: BalanceSide; label: string }) {
  const xs = Math.abs(side.xCount);
  const units = Math.abs(side.units);
  const xNeg = side.xCount < 0;
  const uNeg = side.units < 0;
  const removedU = side.removedUnits ?? 0;
  const removedX = side.removedX ?? 0;

  return (
    <div className="flex-1">
      <div className="flex min-h-[92px] flex-wrap content-end items-end justify-center gap-1.5 rounded-b-xl rounded-t-sm border-2 border-t-0 border-ink-700 bg-ink-950/70 p-3">
        {xs === 0 && units === 0 && <span className="pb-2 text-[13.5px] text-ink-600">vacío (0)</span>}
        {Array.from({ length: Math.min(xs, 12) }).map((_, i) => (
          <Token key={`x${i}`} kind="x" negative={xNeg} faded={i >= xs - removedX && removedX > 0} />
        ))}
        {xs > 12 && <span className="self-center text-[13.5px] text-ink-500">+{xs - 12} más</span>}
        {Array.from({ length: Math.min(units, 24) }).map((_, i) => (
          <Token key={`u${i}`} kind="unit" negative={uNeg} faded={i >= units - removedU && removedU > 0} />
        ))}
        {units > 24 && <span className="self-center text-[13.5px] text-ink-500">+{units - 24} más</span>}
      </div>
      <p className="mt-1.5 text-center font-mono text-[13.5px] text-ink-400">{label}</p>
    </div>
  );
}

function sideLabel(s: BalanceSide): string {
  const parts: string[] = [];
  if (s.xCount !== 0) parts.push(s.xCount === 1 ? 'x' : s.xCount === -1 ? '-x' : `${s.xCount}x`);
  if (s.units !== 0 || parts.length === 0) {
    if (parts.length === 0) parts.push(String(s.units));
    else parts.push(s.units < 0 ? `- ${Math.abs(s.units)}` : `+ ${s.units}`);
  }
  return parts.join(' ');
}

export function BalanceScale({
  left,
  right,
  caption,
}: {
  left: BalanceSide;
  right: BalanceSide;
  caption?: string;
}) {
  return (
    <figure className="animate-fade-up">
      <div className="flex items-end gap-2 sm:gap-4">
        <Pan side={left} label={sideLabel(left)} />
        <div className="pb-8 text-2xl font-bold text-ink-500">=</div>
        <Pan side={right} label={sideLabel(right)} />
      </div>

      {/* Soporte de la balanza */}
      <div className="mx-auto mt-1 h-1 w-2/3 rounded bg-ink-700" />
      <div className="mx-auto h-6 w-1.5 bg-ink-700" />
      <div className="mx-auto h-1.5 w-16 rounded-full bg-ink-700" />

      <figcaption className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px] text-ink-500">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-brand-600" /> caja de peso x (no sabemos cuánto)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-accent-500" /> ficha de peso 1
        </span>
      </figcaption>
      {caption && <p className="mt-2 text-center text-[13.5px] text-ink-400">{caption}</p>}
    </figure>
  );
}
