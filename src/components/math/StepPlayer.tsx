/**
 * Reproductor de pasos: el componente central de la app.
 *
 * Reúne los tres modos que pidió el diseño pedagógico:
 *   • PASO A PASO — se avanza de a uno, con botones, sin ver la solución de golpe.
 *   • EXPLÍCAME   — cada paso agrega el "por qué está permitido hacer esto".
 *   • INTÉNTALO TÚ — antes de revelar un paso, pregunta qué habría que hacer,
 *                    y explica el error de cada opción incorrecta (nunca dice solo "mal").
 */

import { useEffect, useMemo, useState } from 'react';
import type { Solution, Step, StepChoice } from '../../engine/types';
import { Katex, MathLine } from './Katex';
import { Callout } from '../ui';
import { StepVisualView } from '../viz/StepVisual';
import { useProgress } from '../../state/ProgressContext';

export function StepPlayer({
  solution,
  topicId,
  autoRevealAll = false,
}: {
  solution: Solution;
  topicId?: string;
  autoRevealAll?: boolean;
}) {
  const { recordAttempt } = useProgress();
  const total = solution.steps.length;

  const [current, setCurrent] = useState(autoRevealAll ? total : 1);
  const [explain, setExplain] = useState(false);
  const [practice, setPractice] = useState(false);
  const [hintFor, setHintFor] = useState<number | null>(null);
  const [answered, setAnswered] = useState<Record<number, string>>({});
  const [showCheck, setShowCheck] = useState(false);

  // Si cambia el ejercicio, se reinicia el reproductor.
  useEffect(() => {
    setCurrent(autoRevealAll ? solution.steps.length : 1);
    setAnswered({});
    setHintFor(null);
    setShowCheck(false);
  }, [solution, autoRevealAll]);

  const visible = solution.steps.slice(0, current);
  const nextStep = solution.steps[current];
  const finished = current >= total;

  // ¿El próximo paso trae pregunta y estamos en modo práctica?
  const pendingQuestion = practice && nextStep?.question && !answered[nextStep.n] ? nextStep : null;

  const answer = (step: Step, choice: StepChoice) => {
    setAnswered((a) => ({ ...a, [step.n]: choice.id }));
    if (topicId) {
      recordAttempt({
        topicId,
        correct: choice.correct,
        prompt: `${solution.input} — ${step.question?.prompt ?? step.title}`,
        given: choice.label,
        expected: step.question?.choices.find((c) => c.correct)?.label,
      });
    }
    if (choice.correct) setTimeout(() => setCurrent((c) => Math.min(total, c + 1)), 700);
  };

  return (
    <div className="space-y-4">
      {/* ------------------------------- controles ---------------------------- */}
      <div className="no-print flex flex-wrap items-center gap-2">
        <button
          className="btn-ghost"
          onClick={() => setCurrent((c) => Math.max(1, c - 1))}
          disabled={current <= 1}
          title="Paso anterior"
        >
          ← Anterior
        </button>
        <button
          className="btn-primary"
          onClick={() => setCurrent((c) => Math.min(total, c + 1))}
          disabled={finished || !!pendingQuestion}
          title={pendingQuestion ? 'Respondé la pregunta para avanzar' : 'Siguiente paso'}
        >
          ▶ Siguiente paso
        </button>
        <button className="btn-ghost" onClick={() => { setCurrent(1); setAnswered({}); setShowCheck(false); }} title="Volver al principio">
          🔄 Reiniciar
        </button>
        <button
          className="btn-ghost"
          onClick={() => setHintFor(hintFor === current ? null : current)}
          disabled={finished}
          title="Una pista sin revelar el paso"
        >
          💡 Pista
        </button>
        <button
          className={explain ? 'btn-accent' : 'btn-ghost'}
          onClick={() => setExplain((e) => !e)}
          title="Agrega el porqué de cada paso"
        >
          🧠 Explícame {explain ? 'ON' : ''}
        </button>
        <button
          className={practice ? 'btn-accent' : 'btn-ghost'}
          onClick={() => { setPractice((p) => !p); setAnswered({}); }}
          title="Te pregunta antes de mostrar cada paso"
        >
          ✍ Inténtalo tú {practice ? 'ON' : ''}
        </button>
        {!finished && (
          <button className="btn-ghost" onClick={() => setCurrent(total)} disabled={!!pendingQuestion}>
            Ver todo
          </button>
        )}
        <span className="ml-auto text-[13.5px] tabular-nums text-ink-500">
          Paso {Math.min(current, total)} de {total}
        </span>
      </div>

      {/* barra de avance */}
      <div className="h-1 overflow-hidden rounded-full bg-ink-800">
        <div
          className="h-full rounded-full bg-brand-500 transition-all duration-300"
          style={{ width: `${(Math.min(current, total) / total) * 100}%` }}
        />
      </div>

      {/* --------------------------------- pista ------------------------------ */}
      {hintFor === current && nextStep && (
        <Callout tone="idea" title="Pista">
          {nextStep.hint}
        </Callout>
      )}

      {/* ------------------------------ pasos --------------------------------- */}
      <ol className="space-y-3">
        {visible.map((step) => (
          <StepCard key={step.n} step={step} explain={explain} />
        ))}
      </ol>

      {/* --------------------------- inténtalo tú ----------------------------- */}
      {pendingQuestion && (
        <QuestionCard step={pendingQuestion} onAnswer={(c) => answer(pendingQuestion, c)} />
      )}
      {practice && nextStep?.question && answered[nextStep.n] && (
        <FeedbackCard step={nextStep} chosenId={answered[nextStep.n]!} />
      )}

      {/* ------------------------------ resultado ----------------------------- */}
      {finished && (
        <div className="space-y-3">
          <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/30 p-5">
            <p className="text-[13px] uppercase tracking-widest text-emerald-500">Resultado</p>
            <div className="mt-1 text-2xl font-semibold text-emerald-200 sm:text-3xl">
              <Katex tex={solution.resultLatex} fallback={solution.result} />
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-emerald-100/80">{solution.interpretation}</p>
          </div>

          {solution.check && (
            <div className="card overflow-hidden">
              <button
                className="flex w-full items-center justify-between px-4 py-3 text-left text-[15.5px] font-semibold text-ink-100 hover:bg-ink-800/50"
                onClick={() => setShowCheck((s) => !s)}
              >
                <span>✓ Comprobación</span>
                <span className="text-[13.5px] font-normal text-ink-500">{showCheck ? 'ocultar' : 'ver cómo se verifica'}</span>
              </button>
              {showCheck && (
                <div className="space-y-3 border-t border-ink-800 px-4 py-4">
                  <p className="text-[13.5px] text-ink-400">
                    Reemplazamos el resultado en la ecuación <strong className="text-ink-200">original</strong> —
                    nunca en un renglón intermedio, donde podríamos arrastrar un error.
                  </p>
                  {solution.check.map((line, i) => (
                    <div key={i}>
                      <div className="text-lg text-ink-100">
                        {line.latex ? <Katex tex={line.latex} fallback={line.text} /> : <span className="math">{line.text}</span>}
                      </div>
                      {line.note && <p className="mt-0.5 text-[13.5px] text-ink-500">{line.note}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StepCard({ step, explain }: { step: Step; explain: boolean }) {
  return (
    <li className="card animate-fade-up p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[13.5px] font-bold text-white">
          {step.n}
        </span>
        <h3 className="text-[15.5px] font-semibold text-ink-100">{step.title}</h3>
        <span className="chip ml-auto border-ink-800 text-[12px]">{step.rule}</span>
      </div>

      {step.operation && (
        <div className="mt-3 rounded-lg border border-dashed border-ink-700 bg-ink-950/50 px-3 py-2">
          <p className="mb-1 text-[12px] uppercase tracking-wider text-ink-600">La operación, en ambos lados</p>
          <div className="overflow-x-auto text-lg text-ink-300">
            {step.operationLatex ? (
              <Katex tex={step.operationLatex} fallback={step.operation} />
            ) : (
              <span className="math whitespace-pre-wrap">{step.operation}</span>
            )}
          </div>
        </div>
      )}

      <div className="mt-3">
        <MathLine tex={step.latex} text={step.text} size="lg" />
      </div>

      <p className="mt-3 text-[15px] leading-relaxed text-ink-300">{step.explain}</p>

      {explain && (
        <div className="mt-3 rounded-lg border border-accent-600/30 bg-accent-500/[0.07] px-4 py-3">
          <p className="mb-1 flex items-center gap-2 text-[13.5px] font-semibold text-accent-400">
            <span aria-hidden>🧠</span> ¿Por qué puedo hacer esto?
          </p>
          <p className="text-[15px] leading-relaxed text-accent-100/80">{step.why}</p>
        </div>
      )}

      {step.visual && (
        <div className="mt-4 border-t border-ink-800 pt-4">
          <StepVisualView visual={step.visual} />
        </div>
      )}
    </li>
  );
}

function QuestionCard({ step, onAnswer }: { step: Step; onAnswer: (c: StepChoice) => void }) {
  const q = step.question!;
  return (
    <div className="card animate-fade-up border-accent-600/40 p-5">
      <p className="mb-1 text-[13px] uppercase tracking-widest text-accent-500">Inténtalo tú</p>
      <h3 className="text-[17.5px] font-semibold text-ink-50">{q.prompt}</h3>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {q.choices.map((c, i) => (
          <button
            key={c.id}
            onClick={() => onAnswer(c)}
            className="rounded-lg border border-ink-700 bg-ink-950/60 px-4 py-3 text-left text-[15.5px] text-ink-200 transition-colors hover:border-brand-500 hover:bg-ink-800"
          >
            <span className="mr-2 font-semibold text-brand-400">{String.fromCharCode(65 + i)})</span>
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function FeedbackCard({ step, chosenId }: { step: Step; chosenId: string }) {
  const choice = useMemo(() => step.question!.choices.find((c) => c.id === chosenId)!, [step, chosenId]);
  const correct = step.question!.choices.find((c) => c.correct)!;

  if (choice.correct) {
    return (
      <Callout tone="good" title="¡Correcto! 🎉">
        {choice.feedback}
      </Callout>
    );
  }
  return (
    <div className="space-y-2 animate-shake">
      <Callout tone="bad" title="No pasa nada. Veamos por qué…">
        {choice.feedback}
      </Callout>
      <Callout tone="good" title="Lo que sí funciona">
        {correct.label}. {correct.feedback}
      </Callout>
    </div>
  );
}
