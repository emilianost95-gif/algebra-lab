/** Plano cartesiano: graficar una función y leer sus partes. */

import { useMemo, useState } from 'react';
import { Callout, Card, Slider } from '../components/ui';
import { MathInput } from '../components/math/MathInput';
import { CartesianPlane } from '../components/viz/CartesianPlane';
import { tryParseAny } from '../engine/parser';
import { relationToLine } from '../engine/systems';

export function PlanePanel() {
  const [input, setInput] = useState('y = 2x + 1');
  const [px, setPx] = useState(2);
  const [zoom, setZoom] = useState(10);

  const line = useMemo(() => {
    const p = tryParseAny(input);
    if (!p.ok || !p.relation) return null;
    try {
      return relationToLine(p.relation);
    } catch {
      return null;
    }
  }, [input]);

  const py = line && line.vertical === undefined ? line.m * px + line.b : null;

  return (
    <Card
      title="Plano cartesiano"
      subtitle="Escribí una función y movete sobre la recta para ver cómo se relacionan x e y."
      icon="⊹"
    >
      <MathInput
        value={input}
        onChange={setInput}
        label="Función o ecuación de la recta"
        examples={['y = 2x + 1', 'y = -x + 3', 'y = x/2 - 2', 'x + y = 6']}
        showPalette={false}
      />

      {!line && input.trim() && (
        <Callout tone="warn" title="No pude interpretar eso como una recta">
          Probá con la forma y = mx + b, por ejemplo y = 2x + 1.
        </Callout>
      )}

      {line && (
        <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_260px]">
          <div className="rounded-lg border border-ink-800 bg-ink-950/40 p-3">
            <CartesianPlane
              lines={line.vertical === undefined ? [{ m: line.m, b: line.b, label: input }] : []}
              verticals={line.vertical !== undefined ? [{ x: line.vertical }] : []}
              points={py !== null ? [{ x: px, y: py, label: `(${px}, ${Math.round(py * 100) / 100})` }] : []}
              onPickX={setPx}
              showSlopeTriangle={line.vertical === undefined}
              showIntercept={line.vertical === undefined}
              xMin={-zoom}
              xMax={zoom}
              yMin={-zoom}
              yMax={zoom}
              height={420}
              caption="Tocá o arrastrá el gráfico para mover el punto sobre la recta."
            />
          </div>

          <div className="space-y-4">
            <Slider label="Mover el punto (x)" value={px} onChange={setPx} min={-zoom} max={zoom} step={0.5} />
            <Slider label="Zoom" value={zoom} onChange={setZoom} min={4} max={24} />

            {line.vertical === undefined && (
              <>
                <div className="rounded-lg border border-accent-600/30 bg-accent-500/[0.07] p-4">
                  <p className="font-mono text-lg text-accent-200">
                    x = {px}
                    <br />y = {py !== null ? Math.round(py * 100) / 100 : '—'}
                  </p>
                  <p className="mt-2 text-[13.5px] text-accent-100/75">
                    Cuando x = {px}, la función produce y = {py !== null ? Math.round(py * 100) / 100 : '—'}.
                  </p>
                </div>

                <dl className="space-y-2 text-[15.5px]">
                  <div className="rounded-lg border border-ink-800 bg-ink-950/50 px-3 py-2">
                    <dt className="text-[13px] uppercase tracking-wider text-ink-500">Pendiente (m)</dt>
                    <dd className="font-mono text-ink-100">{Math.round(line.m * 100) / 100}</dd>
                    <dd className="mt-0.5 text-[13px] text-ink-500">
                      {line.m > 0
                        ? `Creciente: cada paso a la derecha sube ${Math.round(line.m * 100) / 100}.`
                        : line.m < 0
                        ? `Decreciente: cada paso a la derecha baja ${Math.abs(Math.round(line.m * 100) / 100)}.`
                        : 'Constante: la recta es horizontal.'}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-ink-800 bg-ink-950/50 px-3 py-2">
                    <dt className="text-[13px] uppercase tracking-wider text-ink-500">Intercepto (b)</dt>
                    <dd className="font-mono text-ink-100">{Math.round(line.b * 100) / 100}</dd>
                    <dd className="mt-0.5 text-[13px] text-ink-500">La recta cruza el eje y en (0, {Math.round(line.b * 100) / 100}).</dd>
                  </div>
                  {line.m !== 0 && (
                    <div className="rounded-lg border border-ink-800 bg-ink-950/50 px-3 py-2">
                      <dt className="text-[13px] uppercase tracking-wider text-ink-500">Raíz (corte con el eje x)</dt>
                      <dd className="font-mono text-ink-100">x = {Math.round((-line.b / line.m) * 100) / 100}</dd>
                      <dd className="mt-0.5 text-[13px] text-ink-500">
                        Es la solución de la ecuación {input.replace('y =', '0 =')}.
                      </dd>
                    </div>
                  )}
                </dl>
              </>
            )}
          </div>
        </div>
      )}

      <div className="mt-5">
        <Callout tone="idea" title="La conexión que casi nunca se explica">
          Resolver la ecuación 2x + 1 = 7 es exactamente lo mismo que preguntar "¿en qué x la recta y = 2x + 1 alcanza la
          altura 7?". La solución de la ecuación es la coordenada x de ese punto. Ecuaciones y funciones son dos formas de
          mirar lo mismo.
        </Callout>
      </div>
    </Card>
  );
}
