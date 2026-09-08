/**
 * Modo Explorar: deslizadores para experimentar.
 *
 * No hay ejercicio, no hay respuesta correcta. La idea es mover cosas y ver qué pasa,
 * que es como se construye la intuición: primero se juega, después se formaliza.
 */

import { useState } from 'react';
import { Callout, Card, Slider } from '../components/ui';
import { Katex } from '../components/math/Katex';
import { CartesianPlane } from '../components/viz/CartesianPlane';
import { BalanceScale } from '../components/viz/BalanceScale';

const term = (n: number, v = 'x') => (n === 1 ? v : n === -1 ? `-${v}` : `${n}${v}`);
const signed = (n: number) => (n < 0 ? `- ${Math.abs(n)}` : `+ ${n}`);

export function ExpressionExplorer() {
  const [coef, setCoef] = useState(3);
  const [konst, setKonst] = useState(5);
  const [xVal, setXVal] = useState(2);

  const expr = konst === 0 ? term(coef) : `${term(coef)} ${signed(konst)}`;
  const value = coef * xVal + konst;

  return (
    <Card title="Explorar una expresión" subtitle="Movés los números y la expresión se arma sola." icon="🎛">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Slider label="Coeficiente" value={coef} onChange={setCoef} min={-8} max={8} hint="Cuántas veces se toma la x." />
          <Slider label="Constante" value={konst} onChange={setKonst} min={-12} max={12} hint="El número suelto, sin letra." />
          <Slider label="Valor de x" value={xVal} onChange={setXVal} min={-6} max={6} hint="Con qué número reemplazamos la x." />
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-ink-800 bg-ink-950/60 p-5 text-center">
            <p className="text-[13px] uppercase tracking-widest text-ink-500">Tu expresión</p>
            <div className="mt-2 text-3xl text-ink-50">
              <Katex tex={expr} fallback={expr} />
            </div>
          </div>

          <div className="rounded-xl border border-ink-800 bg-ink-950/60 p-4">
            <p className="text-[13px] uppercase tracking-widest text-ink-500">Si x = {xVal}</p>
            <div className="mt-1 text-lg text-ink-200">
              <span className="math">
                {coef}·({xVal}) {konst !== 0 ? signed(konst) : ''} = {coef * xVal} {konst !== 0 ? signed(konst) : ''} ={' '}
              </span>
              <span className="font-mono text-xl font-bold text-accent-400">{value}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-ink-800 pt-5">
        <BalanceScale
          left={{ xCount: coef, units: konst }}
          right={{ xCount: 0, units: value }}
          caption={`Con x = ${xVal}, las ${Math.abs(coef)} cajas pesan ${coef * xVal} en total. Por eso la expresión vale ${value}.`}
        />
      </div>

      <div className="mt-4">
        <Callout tone="idea" title="Qué mirar mientras movés">
          Cambiar el <strong>coeficiente</strong> cambia cuántas cajas hay. Cambiar la <strong>constante</strong> agrega o
          saca fichas sueltas. Y fijate: cambiar la constante nunca modifica cuánto "pesa" cada caja.
        </Callout>
      </div>
    </Card>
  );
}

export function FunctionExplorer() {
  const [m, setM] = useState(2);
  const [b, setB] = useState(1);
  const [px, setPx] = useState(2);

  const py = m * px + b;
  const eq = `y = ${term(m)} ${b === 0 ? '' : signed(b)}`.trim();

  const trend = m > 0 ? 'creciente' : m < 0 ? 'decreciente' : 'constante';
  const trendText =
    m > 0
      ? `Cada paso a la derecha, la recta sube ${m}. Por eso es creciente.`
      : m < 0
      ? `Cada paso a la derecha, la recta baja ${Math.abs(m)}. Por eso es decreciente.`
      : 'La pendiente es 0: la recta es horizontal, y vale lo mismo para cualquier x.';

  return (
    <Card title="Explorar y = mx + b" subtitle="Mové la pendiente y el intercepto, y mirá qué le pasa a la recta." icon="ƒ">
      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <div className="space-y-5">
          <Slider label="m — pendiente" value={m} onChange={setM} min={-5} max={5} step={0.5} hint="Cuánto sube o baja por cada paso a la derecha." />
          <Slider label="b — intercepto" value={b} onChange={setB} min={-8} max={8} hint="Dónde cruza el eje vertical." />
          <Slider label="Punto: valor de x" value={px} onChange={setPx} min={-8} max={8} step={0.5} />

          <div className="rounded-xl border border-ink-800 bg-ink-950/60 p-4 text-center">
            <div className="text-2xl text-ink-50">
              <Katex tex={eq} fallback={eq} />
            </div>
          </div>

          <div className="rounded-lg border border-accent-600/30 bg-accent-500/[0.07] p-4">
            <p className="text-[13px] uppercase tracking-widest text-accent-500">El punto elegido</p>
            <p className="mt-1 font-mono text-lg text-accent-200">
              x = {px} → y = {Math.round(py * 100) / 100}
            </p>
            <p className="mt-1 text-[13.5px] text-accent-100/70">
              Cuando x = {px}, la función produce y = {Math.round(py * 100) / 100}. Es decir: {m} · {px}
              {b === 0 ? '' : ` ${signed(b)}`} = {Math.round(py * 100) / 100}.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-ink-800 bg-ink-950/40 p-3">
          <CartesianPlane
            lines={[{ m, b, label: eq }]}
            points={[{ x: px, y: py, label: `(${px}, ${Math.round(py * 100) / 100})` }]}
            onPickX={setPx}
            showSlopeTriangle
            showIntercept
            caption="Tocá o arrastrá sobre el gráfico para mover el punto. El triángulo ámbar muestra la pendiente; el círculo verde, el intercepto."
          />
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Callout tone="info" title={`Función ${trend}`}>{trendText}</Callout>
        <Callout tone="info" title="El intercepto">
          Cuando x = 0, y vale {b}. Por eso la recta pasa por el punto (0, {b}). Cambiar b sube o baja la recta entera sin
          inclinarla.
        </Callout>
      </div>
    </Card>
  );
}

export function ExplorerPanel() {
  return (
    <div className="space-y-5">
      <ExpressionExplorer />
      <FunctionExplorer />
    </div>
  );
}
