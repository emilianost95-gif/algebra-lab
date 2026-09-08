/**
 * Recta numérica interactiva.
 *
 * Muestra la suma y la resta como desplazamientos: sumar es moverse a la derecha,
 * restar es moverse a la izquierda. Y muestra que resolver x + a = b es preguntar
 * "¿desde dónde tengo que partir para llegar a b dando un salto de a?".
 */

import { useState } from 'react';
import { Callout, Card, Slider } from '../components/ui';
import { NumberLine, regionForInequality } from '../components/viz/NumberLine';
import { Segmented } from '../components/ui';

type Mode = 'suma' | 'ecuacion' | 'inecuacion';

export function NumberLinePanel() {
  const [mode, setMode] = useState<Mode>('ecuacion');
  const [a, setA] = useState(3);
  const [b, setB] = useState(7);
  const [start, setStart] = useState(2);
  const [op, setOp] = useState<'>' | '<' | '>=' | '<='>('>');

  const solution = b - a;
  const from = Math.min(-2, Math.min(start, solution, b) - 3);
  const to = Math.max(10, Math.max(start + a, b, solution) + 3);

  return (
    <Card title="Recta numérica" subtitle="Ver la suma como un salto, y la solución como un punto." icon="↔">
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'suma', label: 'Sumar es moverse' },
          { value: 'ecuacion', label: 'Resolver x + a = b' },
          { value: 'inecuacion', label: 'Conjunto solución' },
        ]}
      />

      <div className="mt-5">
        {mode === 'suma' && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Slider label="Punto de partida" value={start} onChange={setStart} min={-5} max={10} />
              <Slider label="Cuánto sumo" value={a} onChange={setA} min={-8} max={8} hint="Si es negativo, te movés a la izquierda." />
            </div>
            <div className="mt-4">
              <NumberLine
                from={from}
                to={to}
                marks={[
                  { value: start, label: String(start), color: 'muted' },
                  { value: start + a, label: String(start + a), color: 'good' },
                ]}
                jump={{ from: start, to: start + a, label: `${a >= 0 ? '+' : ''}${a}` }}
                caption={`${start} ${a >= 0 ? '+' : '-'} ${Math.abs(a)} = ${start + a}. Sumar es moverse ${a >= 0 ? 'a la derecha' : 'a la izquierda'}.`}
                height={130}
              />
            </div>
            <Callout tone="idea" title="Por qué esto importa">
              Toda la resolución de ecuaciones es esto mismo: moverse en la recta. Cuando "restás 5 en ambos lados", estás
              corriendo los dos lados la misma cantidad, y por eso la relación entre ellos no cambia.
            </Callout>
          </>
        )}

        {mode === 'ecuacion' && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Slider label="a (lo que se suma a x)" value={a} onChange={setA} min={-9} max={9} />
              <Slider label="b (el resultado)" value={b} onChange={setB} min={-9} max={15} />
            </div>
            <div className="mt-3 rounded-xl border border-ink-800 bg-ink-950/60 p-4 text-center">
              <p className="font-mono text-2xl text-ink-50">
                x {a >= 0 ? '+' : '-'} {Math.abs(a)} = {b}
              </p>
              <p className="mt-1 font-mono text-lg text-accent-400">x = {solution}</p>
            </div>
            <div className="mt-4">
              <NumberLine
                from={from}
                to={to}
                marks={[
                  { value: solution, label: `x = ${solution}`, color: 'accent' },
                  { value: b, label: String(b), color: 'good' },
                ]}
                jump={{ from: solution, to: b, label: `${a >= 0 ? '+' : ''}${a}` }}
                caption={`Partiendo de x = ${solution} y saltando ${a >= 0 ? '+' : ''}${a}, llegás a ${b}. Por eso x vale ${solution}.`}
                height={140}
              />
            </div>
            <Callout tone="info" title="Leerlo al revés">
              Para encontrar el punto de partida hacés el salto <strong>al revés</strong>: desde {b} retrocedés {a >= 0 ? a : `y avanzás ${Math.abs(a)}`}
              , y caés en {solution}. Eso es exactamente "restar a en ambos lados".
            </Callout>
          </>
        )}

        {mode === 'inecuacion' && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Slider label="Valor límite" value={b} onChange={setB} min={-8} max={12} />
              <div>
                <span className="label">Signo</span>
                <Segmented
                  value={op}
                  onChange={setOp}
                  options={[
                    { value: '>', label: 'x > b' },
                    { value: '>=', label: 'x ≥ b' },
                    { value: '<', label: 'x < b' },
                    { value: '<=', label: 'x ≤ b' },
                  ]}
                />
              </div>
            </div>
            <div className="mt-4">
              <NumberLine
                from={b - 8}
                to={b + 8}
                region={regionForInequality(op, b, b - 8, b + 8)}
                marks={[]}
                caption={
                  op.includes('=')
                    ? `El punto lleno en ${b} significa que el ${b} SÍ forma parte de la solución.`
                    : `El punto hueco en ${b} significa que el ${b} NO forma parte de la solución.`
                }
                height={130}
              />
            </div>
            <Callout tone="idea" title="Punto lleno vs. punto hueco">
              Es la única diferencia visual entre &lt; y ≤, y en un examen vale puntos. Lleno = incluido. Hueco = excluido.
            </Callout>
          </>
        )}
      </div>
    </Card>
  );
}
