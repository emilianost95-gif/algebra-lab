/**
 * Recta numérica interactiva.
 *
 * Sirve para tres cosas distintas y por eso es tan flexible:
 *  - mostrar dónde cae la solución de una ecuación (un punto);
 *  - sombrear el conjunto solución de una inecuación (un tramo);
 *  - animar un desplazamiento (x → x + 3) para que se vea que sumar es "moverse a la derecha".
 */

import type { NumberLineMark } from '../../engine/types';

export interface NumberLineJump {
  from: number;
  to: number;
  label: string;
}

export interface NumberLineRegion {
  /** desde dónde se sombrea; -Infinity vale */
  from: number;
  to: number;
  /** punto lleno (incluye el extremo) o hueco */
  closedStart?: boolean;
  closedEnd?: boolean;
}

const COLORS = {
  brand: '#59aaff',
  accent: '#fbbf24',
  muted: '#7590b0',
  good: '#34d399',
} as const;

export function NumberLine({
  from,
  to,
  marks = [],
  region,
  jump,
  caption,
  height = 110,
}: {
  from: number;
  to: number;
  marks?: NumberLineMark[];
  region?: NumberLineRegion;
  jump?: NumberLineJump;
  caption?: string;
  height?: number;
}) {
  const W = 640;
  const padding = 28;
  const span = Math.max(1, to - from);
  const x = (v: number) => padding + ((v - from) / span) * (W - padding * 2);
  const axisY = height - 42;

  // Marcas enteras; si el rango es grande, se muestran de a saltos para no amontonar.
  const stepTick = Math.max(1, Math.ceil(span / 20));
  const ticks: number[] = [];
  for (let v = Math.ceil(from); v <= to; v += stepTick) ticks.push(v);

  const clampX = (v: number) => Math.max(padding, Math.min(W - padding, x(v)));

  return (
    <figure className="animate-fade-up">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="w-full"
        role="img"
        aria-label={caption ?? 'Recta numérica'}
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Región sombreada (conjunto solución) */}
        {region && (
          <g>
            <rect
              x={clampX(Number.isFinite(region.from) ? region.from : from)}
              y={axisY - 22}
              width={Math.max(
                0,
                clampX(Number.isFinite(region.to) ? region.to : to) -
                  clampX(Number.isFinite(region.from) ? region.from : from),
              )}
              height={44}
              fill={COLORS.accent}
              opacity={0.14}
            />
            <line
              x1={clampX(Number.isFinite(region.from) ? region.from : from)}
              x2={clampX(Number.isFinite(region.to) ? region.to : to)}
              y1={axisY}
              y2={axisY}
              stroke={COLORS.accent}
              strokeWidth={4}
              opacity={0.85}
            />
          </g>
        )}

        {/* Eje */}
        <line x1={padding - 12} x2={W - padding + 12} y1={axisY} y2={axisY} stroke="#3f597a" strokeWidth={2} />
        <polygon
          points={`${W - padding + 12},${axisY} ${W - padding + 3},${axisY - 5} ${W - padding + 3},${axisY + 5}`}
          fill="#3f597a"
        />
        <polygon
          points={`${padding - 12},${axisY} ${padding - 3},${axisY - 5} ${padding - 3},${axisY + 5}`}
          fill="#3f597a"
        />

        {/* Marcas enteras */}
        {ticks.map((v) => (
          <g key={v}>
            <line x1={x(v)} x2={x(v)} y1={axisY - 6} y2={axisY + 6} stroke={v === 0 ? '#7590b0' : '#344863'} strokeWidth={v === 0 ? 2 : 1.5} />
            <text
              x={x(v)}
              y={axisY + 22}
              textAnchor="middle"
              className="fill-ink-500"
              fontSize="14"
              fontFamily="ui-monospace, monospace"
            >
              {v}
            </text>
          </g>
        ))}

        {/* Salto animado: x -> x + k */}
        {jump && (
          <g>
            <path
              d={`M ${clampX(jump.from)} ${axisY - 8} Q ${(clampX(jump.from) + clampX(jump.to)) / 2} ${axisY - 46} ${clampX(jump.to)} ${axisY - 8}`}
              fill="none"
              stroke={COLORS.brand}
              strokeWidth={2.5}
              strokeDasharray="4 3"
              markerEnd="url(#arrow)"
            />
            <text
              x={(clampX(jump.from) + clampX(jump.to)) / 2}
              y={axisY - 50}
              textAnchor="middle"
              fill={COLORS.brand}
              fontSize="14"
              fontFamily="ui-monospace, monospace"
            >
              {jump.label}
            </text>
            <defs>
              <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L7,3 z" fill={COLORS.brand} />
              </marker>
            </defs>
          </g>
        )}

        {/* Puntos marcados */}
        {marks.map((m, i) => {
          const color = COLORS[m.color ?? 'brand'];
          return (
            <g key={i} className="animate-pop">
              <circle cx={clampX(m.value)} cy={axisY} r={7} fill={color} stroke="#111825" strokeWidth={2} />
              <text
                x={clampX(m.value)}
                y={axisY - 16}
                textAnchor="middle"
                fill={color}
                fontSize="16"
                fontWeight="600"
                fontFamily="ui-monospace, monospace"
              >
                {m.label}
              </text>
            </g>
          );
        })}

        {/* Extremos abierto/cerrado de la región */}
        {region && Number.isFinite(region.from) && (
          <circle
            cx={clampX(region.from)}
            cy={axisY}
            r={6}
            fill={region.closedStart ? COLORS.accent : '#111825'}
            stroke={COLORS.accent}
            strokeWidth={2.5}
          />
        )}
        {region && Number.isFinite(region.to) && (
          <circle
            cx={clampX(region.to)}
            cy={axisY}
            r={6}
            fill={region.closedEnd ? COLORS.accent : '#111825'}
            stroke={COLORS.accent}
            strokeWidth={2.5}
          />
        )}
      </svg>
      {caption && <figcaption className="mt-1 text-center text-[13.5px] text-ink-400">{caption}</figcaption>}
    </figure>
  );
}

/** Convierte una solución de inecuación en la región a sombrear. */
export function regionForInequality(op: string, value: number, from: number, to: number): NumberLineRegion {
  switch (op) {
    case '>':
      return { from: value, to, closedStart: false };
    case '>=':
      return { from: value, to, closedStart: true };
    case '<':
      return { from, to: value, closedEnd: false };
    case '<=':
      return { from, to: value, closedEnd: true };
    default:
      return { from: value, to: value, closedStart: true, closedEnd: true };
  }
}
