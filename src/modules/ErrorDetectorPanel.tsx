/**
 * Detector de errores: resolvés vos, renglón por renglón, y la app revisa cada paso.
 *
 * Es distinto de "ver la solución": acá el que trabaja sos vos. La app solo interviene
 * cuando un renglón cambia la solución, y en ese caso trata de identificar *qué* error
 * concreto se cometió, no solamente que hay uno.
 */

import { useState } from 'react';
import { Callout, Card, Chip } from '../components/ui';
import { MathInput } from '../components/math/MathInput';
import { checkStep, type Diagnosis } from '../engine/errors';
import { useProgress } from '../state/ProgressContext';

interface Line {
  text: string;
  diagnosis: Diagnosis;
}

export function ErrorDetectorPanel({ topicId = 'ecuaciones' }: { topicId?: string }) {
  const { recordAttempt } = useProgress();
  const [start, setStart] = useState('2x + 5 = 15');
  const [started, setStarted] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState('');

  const lastLine = lines.length ? lines[lines.length - 1]!.text : started;

  const addLine = () => {
    if (!draft.trim() || !lastLine) return;
    const diagnosis = checkStep(lastLine, draft);
    setLines((ls) => [...ls, { text: draft, diagnosis }]);
    recordAttempt({
      topicId,
      correct: diagnosis.severity === 'ok',
      prompt: `Verificar paso desde ${lastLine}`,
      given: draft,
      expected: diagnosis.correctLine,
    });
    if (diagnosis.severity === 'ok') setDraft('');
  };

  const reset = () => {
    setStarted(null);
    setLines([]);
    setDraft('');
  };

  return (
    <Card
      title="Tu resolución, renglón por renglón"
      subtitle="Escribís vos. Yo reviso cada paso y te digo exactamente qué pasó."
      icon="🔍"
      actions={started && <button className="btn-ghost" onClick={reset}>Empezar de nuevo</button>}
    >
      {!started ? (
        <div className="space-y-3">
          <MathInput
            value={start}
            onChange={setStart}
            onSubmit={() => setStarted(start)}
            label="Ecuación para resolver"
            examples={['2x + 5 = 15', '3x - 4 = 2x + 8', '4(x - 1) = 12']}
            submitLabel="Empezar a resolver"
          />
          <Callout tone="info" title="Cómo funciona">
            Vas escribiendo un renglón por vez, como en el cuaderno. Después de cada uno te digo si la transformación es
            válida. Si no lo es, te explico qué error fue y cómo se escribe correctamente. Podés resolver por el camino que
            quieras: cualquier paso que conserve la solución lo doy por bueno.
          </Callout>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-lg border border-ink-800 bg-ink-950/60 px-4 py-3">
            <p className="text-[13px] uppercase tracking-wider text-ink-600">Punto de partida</p>
            <p className="math text-xl text-ink-50">{started}</p>
          </div>

          {lines.map((l, i) => (
            <div key={i} className="animate-fade-up space-y-2">
              <div
                className={`flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 ${
                  l.diagnosis.severity === 'ok'
                    ? 'border-emerald-800/60 bg-emerald-950/20'
                    : 'border-rose-800/60 bg-rose-950/20'
                }`}
              >
                <span className="text-lg">{l.diagnosis.severity === 'ok' ? '✓' : '✕'}</span>
                <span className="math text-xl text-ink-50">{l.text}</span>
                <Chip tone={l.diagnosis.severity === 'ok' ? 'brand' : 'accent'}>{l.diagnosis.title}</Chip>
              </div>

              <div className="pl-4">
                <Callout tone={l.diagnosis.severity === 'ok' ? 'good' : 'bad'}>
                  <p>{l.diagnosis.message}</p>
                  {l.diagnosis.rule && (
                    <p className="mt-2 text-[14px] opacity-80">
                      <strong>Regla:</strong> {l.diagnosis.rule}
                    </p>
                  )}
                  {l.diagnosis.correction && (
                    <div className="mt-2 rounded-md bg-black/25 px-3 py-2 font-mono text-[15px] leading-relaxed">
                      {l.diagnosis.correction.map((c, k) => (
                        <div key={k}>{c}</div>
                      ))}
                    </div>
                  )}
                </Callout>
              </div>
            </div>
          ))}

          <div className="rounded-lg border border-dashed border-ink-700 p-3">
            <MathInput
              value={draft}
              onChange={setDraft}
              onSubmit={addLine}
              label="Escribí el siguiente renglón"
              placeholder="Por ejemplo: 2x = 10"
              showPalette={false}
              submitLabel="Verificar este paso"
            />
          </div>

          <Callout tone="idea" title="Consejo que cambia todo">
            Antes de escribir el renglón siguiente, escribí el <strong>renglón intermedio</strong> con la operación en los
            dos lados. Por ejemplo, en vez de saltar de <code>2x + 5 = 15</code> a <code>2x = 10</code>, pasá por{' '}
            <code>2x + 5 - 5 = 15 - 5</code>. Los errores de signo casi desaparecen.
          </Callout>
        </div>
      )}
    </Card>
  );
}
