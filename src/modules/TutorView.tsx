/**
 * "Profe Álgebra": el asistente pedagógico.
 *
 * Prioriza enseñar el procedimiento sobre resolver el ejercicio. Si detecta que le
 * pasaste una ecuación, no la resuelve de una: te ofrece llevarla al resolutor paso a paso.
 */

import { useRef, useState } from 'react';
import { Callout, Card, RichText } from '../components/ui';
import { askTutor, FEATURED_QUESTIONS, type TutorAnswer } from '../content/tutor';
import { getTopic } from '../content/topics';

interface Turn {
  question: string;
  answer: TutorAnswer;
}

export function TutorView({ onGoToSolver, onGoToTopic }: { onGoToSolver: (expr: string) => void; onGoToTopic: (id: string) => void }) {
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  const ask = (q: string) => {
    if (!q.trim()) return;
    const answer = askTutor(q);
    setTurns((t) => [...t, { question: q, answer }]);
    setInput('');
    requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }));
  };

  return (
    <div className="space-y-5">
      <header>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-500/15 text-xl">🤖</span>
          <div>
            <h1 className="text-2xl font-bold text-ink-50">Profe Álgebra</h1>
            <p className="text-[15.5px] text-ink-400">Preguntame conceptos. Te explico el porqué, no solo el resultado.</p>
          </div>
        </div>
      </header>

      <Card>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && ask(input)}
            placeholder="Por ejemplo: ¿por qué cambio el signo al pasar un término?"
          />
          <button className="btn-primary shrink-0" onClick={() => ask(input)} disabled={!input.trim()}>
            Preguntar
          </button>
        </div>

        {turns.length === 0 && (
          <div className="mt-4">
            <p className="label">Las preguntas que más se hacen</p>
            <div className="flex flex-wrap gap-2">
              {FEATURED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => ask(q)}
                  className="rounded-lg border border-ink-800 bg-ink-950/60 px-3 py-2 text-left text-[15px] text-ink-300 transition-colors hover:border-brand-600 hover:text-white"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      {turns.map((t, i) => (
        <div key={i} className="space-y-3">
          <div className="flex justify-end">
            <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-brand-600 px-4 py-2.5 text-[15.5px] text-white">{t.question}</p>
          </div>

          <Card>
            {t.answer.entry ? (
              <>
                <p className="mb-2 text-[15.5px] font-semibold text-ink-50">{t.answer.entry.question}</p>
                <RichText text={t.answer.entry.answer} />

                <div className="mt-4 flex flex-wrap gap-2 border-t border-ink-800 pt-4">
                  {t.answer.entry.topicId && (
                    <button className="btn-ghost text-[13.5px]" onClick={() => onGoToTopic(t.answer.entry!.topicId!)}>
                      📖 Ir al tema: {getTopic(t.answer.entry.topicId)?.title}
                    </button>
                  )}
                  {t.answer.suggestions.map((s) => (
                    <button key={s} className="btn-ghost text-[13.5px]" onClick={() => ask(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <RichText text={t.answer.fallback ?? ''} />
                <div className="mt-3 flex flex-wrap gap-2">
                  {t.answer.suggestions.map((s) => (
                    <button key={s} className="btn-ghost text-[13.5px]" onClick={() => ask(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </>
            )}

            {t.answer.detectedMath && (
              <div className="mt-4">
                <Callout tone="idea" title="Veo una expresión en tu pregunta">
                  Puedo mostrarte la resolución paso a paso de{' '}
                  <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono">{t.answer.detectedMath}</code> — pero
                  probá primero vos, que ahí es donde se aprende.
                  <div className="mt-2">
                    <button className="btn-ghost text-[13.5px]" onClick={() => onGoToSolver(t.answer.detectedMath!)}>
                      ⚖ Llevarlo al resolutor
                    </button>
                  </div>
                </Callout>
              </div>
            )}
          </Card>
        </div>
      ))}
      <div ref={endRef} />

      {turns.length > 0 && (
        <Callout tone="info" title="Cómo funciona este asistente">
          Profe Álgebra no se conecta a internet ni a ninguna inteligencia artificial externa: es una base de conocimiento
          escrita a mano dentro de la propia app. Por eso funciona sin conexión y siempre responde lo mismo — pero también
          por eso hay preguntas que no sabe contestar.
        </Callout>
      )}
    </div>
  );
}
