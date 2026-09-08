/** Traductor bidireccional entre castellano y lenguaje algebraico. */

import { useMemo, useState } from 'react';
import { Callout, Card, Segmented } from '../components/ui';
import { Katex } from '../components/math/Katex';
import { algebraToText, textToAlgebra, TRANSLATOR_EXAMPLES } from '../engine/translator';
import { tryParseAny } from '../engine/parser';
import { nodeToLatex, relationToLatex } from '../engine/printer';

type Direction = 'toAlgebra' | 'toText';

export function TranslatorPanel() {
  const [dir, setDir] = useState<Direction>('toAlgebra');
  const [input, setInput] = useState('');

  const result = useMemo(() => {
    if (!input.trim()) return null;
    return dir === 'toAlgebra' ? textToAlgebra(input) : algebraToText(input);
  }, [input, dir]);

  const latex = useMemo(() => {
    if (dir !== 'toAlgebra' || !result?.ok) return null;
    const p = tryParseAny(result.result);
    if (!p.ok) return null;
    return p.relation ? relationToLatex(p.relation) : p.expression ? nodeToLatex(p.expression) : null;
  }, [result, dir]);

  return (
    <Card
      title="Traductor de lenguaje algebraico"
      subtitle="Del castellano a los símbolos, y de vuelta. Con la regla aplicada en cada pedazo."
      icon="⇄"
      actions={
        <Segmented
          value={dir}
          onChange={(d) => { setDir(d); setInput(''); }}
          options={[
            { value: 'toAlgebra', label: 'Texto → Álgebra' },
            { value: 'toText', label: 'Álgebra → Texto' },
          ]}
        />
      }
    >
      <label className="label">{dir === 'toAlgebra' ? 'Escribilo en castellano' : 'Escribí la expresión'}</label>
      <textarea
        className="input min-h-[76px] resize-y"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder={
          dir === 'toAlgebra'
            ? 'Por ejemplo: el doble de un número más cinco'
            : 'Por ejemplo: 4x + 7'
        }
      />

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="self-center text-[13px] uppercase tracking-wider text-ink-600">Ejemplos</span>
        {TRANSLATOR_EXAMPLES.slice(0, 6).map((ex) => (
          <button
            key={ex.text}
            onClick={() => setInput(dir === 'toAlgebra' ? ex.text : ex.algebra)}
            className="rounded-md border border-ink-800 bg-ink-900 px-2 py-1 text-[13.5px] text-ink-300 transition-colors hover:border-brand-600 hover:text-white"
          >
            {dir === 'toAlgebra' ? ex.text : ex.algebra}
          </button>
        ))}
      </div>

      {result && (
        <div className="mt-5 space-y-4">
          <div
            className={`rounded-xl border p-5 ${
              result.ok ? 'border-brand-800/70 bg-brand-950/40' : 'border-amber-800/50 bg-amber-950/20'
            }`}
          >
            <p className="text-[13px] uppercase tracking-widest text-ink-500">Traducción</p>
            {result.ok ? (
              <div className="mt-1 text-2xl text-ink-50">
                {latex ? <Katex tex={latex} fallback={result.result} /> : <span className="math">{result.result}</span>}
              </div>
            ) : (
              <p className="mt-1 text-[15.5px] text-amber-200">{result.note}</p>
            )}
          </div>

          {result.rules.length > 0 && (
            <div>
              <p className="label">Qué regla apliqué en cada parte</p>
              <ul className="space-y-1.5">
                {result.rules.map((r, i) => (
                  <li key={i} className="flex flex-wrap items-baseline gap-2 rounded-lg border border-ink-800 bg-ink-950/50 px-3 py-2 text-[15.5px]">
                    <span className="text-ink-200">"{r.phrase}"</span>
                    <span className="text-ink-600">→</span>
                    <span className="math font-semibold text-brand-300">{r.symbol}</span>
                    <span className="w-full text-[13px] text-ink-500">{r.why}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.unknown && result.unknown.length > 0 && (
            <Callout tone="warn" title="Palabras que no reconocí">
              {result.unknown.join(', ')}. Probá con las expresiones del diccionario: doble, triple, mitad, aumentado en,
              disminuido en, es igual a.
            </Callout>
          )}

          {dir === 'toAlgebra' && (
            <Callout tone="idea" title="Ojo con el orden en la resta">
              "Cinco menos un número" es 5 - x, pero "un número menos cinco" es x - 5. No dan lo mismo: si x = 2, la
              primera vale 3 y la segunda -3.
            </Callout>
          )}
        </div>
      )}
    </Card>
  );
}
