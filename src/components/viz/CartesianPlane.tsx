/**
 * Plano cartesiano interactivo.
 *
 * Dibujado a mano en SVG en vez de usar una librería de gráficos. Razón: acá el gráfico
 * no es un reporte de datos, es material didáctico. Necesitamos control fino sobre el
 * triángulo de pendiente, el punto arrastrable, el resaltado del intercepto y las
 * etiquetas de cuadrante, y eso pelea contra las abstracciones de Recharts o Plotly.
 * Además, cero peso extra en el bundle.
 */

import { useCallback, useRef, useState } from 'react';

export interface PlaneLine {
  label?: string;
  m: number;
  b: number;
  color?: string;
  dashed?: boolean;
}

export interface PlanePoint {
  x: number;
  y: number;
  label?: string;
  color?: string;
}

const LINE_COLORS = ['#59aaff', '#fbbf24', '#34d399', '#f472b6'];

export function CartesianPlane({
  lines = [],
  verticals = [],
  points = [],
  xMin = -10,
  xMax = 10,
  yMin = -10,
  yMax = 10,
  onPickX,
  showSlopeTriangle = false,
  showIntercept = false,
  caption,
  height = 380,
}: {
  lines?: PlaneLine[];
  verticals?: { x: number; label?: string }[];
  points?: PlanePoint[];
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  /** si se pasa, el plano es interactivo: al hacer clic o arrastrar informa la x elegida */
  onPickX?: (x: number) => void;
  showSlopeTriangle?: boolean;
  showIntercept?: boolean;
  caption?: string;
  height?: number;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);

  const W = 560;
  const H = height;
  const pad = 26;

  const sx = (v: number) => pad + ((v - xMin) / (xMax - xMin)) * (W - pad * 2);
  const sy = (v: number) => H - pad - ((v - yMin) / (yMax - yMin)) * (H - pad * 2);

  const clampY = (v: number) => Math.max(yMin, Math.min(yMax, v));

  const toData = useCallback(
    (clientX: number): number => {
      const svg = svgRef.current;
      if (!svg) return 0;
      const rect = svg.getBoundingClientRect();
      const px = ((clientX - rect.left) / rect.width) * W;
      const raw = xMin + ((px - pad) / (W - pad * 2)) * (xMax - xMin);
      return Math.max(xMin, Math.min(xMax, Math.round(raw * 4) / 4));
    },
    [xMin, xMax],
  );

  const handle = (clientX: number) => onPickX?.(toData(clientX));

  const gridStep = Math.max(1, Math.round((xMax - xMin) / 20));
  const xTicks: number[] = [];
  for (let v = Math.ceil(xMin); v <= xMax; v += gridStep) xTicks.push(v);
  const yTicks: number[] = [];
  for (let v = Math.ceil(yMin); v <= yMax; v += gridStep) yTicks.push(v);

  /** Recorta la recta al rectángulo visible. */
  const segment = (l: PlaneLine) => {
    const pts: [number, number][] = [];
    const yAtXmin = l.m * xMin + l.b;
    const yAtXmax = l.m * xMax + l.b;
    if (yAtXmin >= yMin && yAtXmin <= yMax) pts.push([xMin, yAtXmin]);
    if (yAtXmax >= yMin && yAtXmax <= yMax) pts.push([xMax, yAtXmax]);
    if (l.m !== 0) {
      const xAtYmin = (yMin - l.b) / l.m;
      const xAtYmax = (yMax - l.b) / l.m;
      if (xAtYmin >= xMin && xAtYmin <= xMax) pts.push([xAtYmin, yMin]);
      if (xAtYmax >= xMin && xAtYmax <= xMax) pts.push([xAtYmax, yMax]);
    }
    if (pts.length < 2) return null;
    // nos quedamos con los dos más separados
    pts.sort((a, b) => a[0] - b[0]);
    return [pts[0]!, pts[pts.length - 1]!] as const;
  };

  return (
    <figure className="animate-fade-up">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className={`w-full touch-none select-none ${onPickX ? 'cursor-crosshair' : ''}`}
        role="img"
        aria-label={caption ?? 'Plano cartesiano'}
        onPointerDown={(e) => {
          if (!onPickX) return;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          setDragging(true);
          handle(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) handle(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerLeave={() => setDragging(false)}
      >
        {/* Grilla */}
        <g stroke="#2d3e53" strokeWidth={1}>
          {xTicks.map((v) => (
            <line key={`gx${v}`} x1={sx(v)} x2={sx(v)} y1={pad} y2={H - pad} opacity={v === 0 ? 0 : 0.45} />
          ))}
          {yTicks.map((v) => (
            <line key={`gy${v}`} x1={pad} x2={W - pad} y1={sy(v)} y2={sy(v)} opacity={v === 0 ? 0 : 0.45} />
          ))}
        </g>

        {/* Ejes */}
        <line x1={pad} x2={W - pad} y1={sy(0)} y2={sy(0)} stroke="#7590b0" strokeWidth={1.8} />
        <line x1={sx(0)} x2={sx(0)} y1={pad} y2={H - pad} stroke="#7590b0" strokeWidth={1.8} />
        <text x={W - pad + 4} y={sy(0) + 4} fill="#7590b0" fontSize="15.5" fontStyle="italic">x</text>
        <text x={sx(0) + 6} y={pad - 6} fill="#7590b0" fontSize="15.5" fontStyle="italic">y</text>

        {/* Números en los ejes */}
        {xTicks.filter((v) => v !== 0).map((v) => (
          <text key={`tx${v}`} x={sx(v)} y={sy(0) + 15} textAnchor="middle" fill="#537094" fontSize="12.5" fontFamily="ui-monospace, monospace">
            {v}
          </text>
        ))}
        {yTicks.filter((v) => v !== 0).map((v) => (
          <text key={`ty${v}`} x={sx(0) - 7} y={sy(v) + 3.5} textAnchor="end" fill="#537094" fontSize="12.5" fontFamily="ui-monospace, monospace">
            {v}
          </text>
        ))}

        {/* Rectas verticales (ecuaciones tipo x = k) */}
        {verticals.map((v, i) => (
          <line key={`v${i}`} x1={sx(v.x)} x2={sx(v.x)} y1={pad} y2={H - pad} stroke={LINE_COLORS[i % 4]} strokeWidth={2.5} />
        ))}

        {/* Rectas */}
        {lines.map((l, i) => {
          const seg = segment(l);
          if (!seg) return null;
          const color = l.color ?? LINE_COLORS[i % LINE_COLORS.length]!;
          return (
            <line
              key={`l${i}`}
              x1={sx(seg[0][0])}
              y1={sy(seg[0][1])}
              x2={sx(seg[1][0])}
              y2={sy(seg[1][1])}
              stroke={color}
              strokeWidth={2.6}
              strokeDasharray={l.dashed ? '6 4' : undefined}
              strokeLinecap="round"
            />
          );
        })}

        {/* Triángulo de pendiente sobre la primera recta */}
        {showSlopeTriangle && lines[0] && (() => {
          const l = lines[0]!;
          const x0 = 0 >= xMin && 1 <= xMax ? 0 : Math.round((xMin + xMax) / 2);
          const y0 = l.m * x0 + l.b;
          const y1 = l.m * (x0 + 1) + l.b;
          if (clampY(y0) !== y0 || clampY(y1) !== y1) return null;
          return (
            <g>
              <line x1={sx(x0)} y1={sy(y0)} x2={sx(x0 + 1)} y2={sy(y0)} stroke="#fbbf24" strokeWidth={2} />
              <line x1={sx(x0 + 1)} y1={sy(y0)} x2={sx(x0 + 1)} y2={sy(y1)} stroke="#fbbf24" strokeWidth={2} />
              <text x={sx(x0 + 0.5)} y={sy(y0) + 15} textAnchor="middle" fill="#fbbf24" fontSize="13" fontFamily="ui-monospace, monospace">
                +1
              </text>
              <text x={sx(x0 + 1) + 6} y={sy((y0 + y1) / 2) + 4} fill="#fbbf24" fontSize="13" fontFamily="ui-monospace, monospace">
                {l.m > 0 ? '+' : ''}{Math.round(l.m * 100) / 100}
              </text>
            </g>
          );
        })()}

        {/* Intercepto */}
        {showIntercept && lines[0] && clampY(lines[0].b) === lines[0].b && (
          <g>
            <circle cx={sx(0)} cy={sy(lines[0].b)} r={5} fill="none" stroke="#34d399" strokeWidth={2.5} />
            <text x={sx(0) + 10} y={sy(lines[0].b) - 8} fill="#34d399" fontSize="13" fontFamily="ui-monospace, monospace">
              (0, {Math.round(lines[0].b * 100) / 100})
            </text>
          </g>
        )}

        {/* Puntos */}
        {points.map((p, i) => {
          if (p.x < xMin || p.x > xMax || p.y < yMin || p.y > yMax) return null;
          const color = p.color ?? '#fbbf24';
          return (
            <g key={`p${i}`} className="animate-pop">
              <line x1={sx(p.x)} y1={sy(p.y)} x2={sx(p.x)} y2={sy(0)} stroke={color} strokeWidth={1.2} strokeDasharray="3 3" opacity={0.7} />
              <line x1={sx(p.x)} y1={sy(p.y)} x2={sx(0)} y2={sy(p.y)} stroke={color} strokeWidth={1.2} strokeDasharray="3 3" opacity={0.7} />
              <circle cx={sx(p.x)} cy={sy(p.y)} r={6.5} fill={color} stroke="#111825" strokeWidth={2} />
              {p.label && (
                <text
                  x={sx(p.x) + 11}
                  y={sy(p.y) - 9}
                  fill={color}
                  fontSize="14"
                  fontWeight="600"
                  fontFamily="ui-monospace, monospace"
                >
                  {p.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {lines.some((l) => l.label) && (
        <div className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px]">
          {lines.map((l, i) =>
            l.label ? (
              <span key={i} className="flex items-center gap-1.5 text-ink-400">
                <span
                  className="inline-block h-0.5 w-5 rounded"
                  style={{ background: l.color ?? LINE_COLORS[i % LINE_COLORS.length] }}
                />
                <span className="font-mono">{l.label}</span>
              </span>
            ) : null,
          )}
        </div>
      )}
      {caption && <figcaption className="mt-2 text-center text-[13.5px] text-ink-400">{caption}</figcaption>}
    </figure>
  );
}
