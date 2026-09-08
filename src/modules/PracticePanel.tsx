/**
 * Generador de ejercicios + práctica con corrección explicada.
 *
 * Cuando respondés mal, no dice "incorrecto" y listo: te ofrece la resolución paso a paso
 * del ejercicio que acabás de fallar, que es el momento en que más se aprende.
 */

import { useCallback, useMemo, useState } from 'react';
import { Callout, Card, Chip, Segmented, Stat } from '../components/ui';
import { Katex } from '../components/math/Katex';
import { StepPlayer } from '../components/math/StepPlayer';
import { MathInput } from '../components/math/MathInput';
import {
  checkAnswer, generateExercise, GENERATABLE_TOPICS, type Difficulty, type Exercise,
} from '../engine/generator';
import { TOPICS } from '../content/topics';
import { parseAny } from '../engine/parser';
import { solveRelation } from '../engine/solve';
import { solveSystem } from '../engine/systems';
import { safeSimplify } from '../engine/simplify';
import { factor } from '../engine/factor';
import { relationToLatex, nodeToLatex } from '../engine/printer';
import type { Solution } from '../engine/types';
import { useProgress } from '../state/ProgressContext';

const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: 'facil', label: '🟢 Fácil' },
  { value: 'intermedio', label: '🟡 Intermedio' },
  { value: 'dificil', label: '🔴 Difícil' },
];

export function PracticePanel({ topicId }: { topicId?: string }) {
  const { recordAttempt, topics, accuracy } = useProgress();
  const generatable = useMemo(
    () => TOPICS.filter((t) => GENERATABLE_TOPICS.includes(t.id)),
    [],
  );
  const [topic, setTopic] = useState(topicId && GENERATABLE_TOPICS.includes(topicId) ? topicId : 'ecuaciones');
  const [difficulty, setDifficulty] = useState<Difficulty>('facil');
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [answer, setAnswer] = useState('');
  const [verdict, setVerdict] = useState<'none' | 'ok' | 'bad'>('none');
  const [showSolution, setShowSolution] = useState(false);

  const generate = useCallback(() => {
    setExercise(generateExercise(topic, difficulty));
    setAnswer('');
    setVerdict('none');
    setShowSolution(false);
  }, [topic, difficulty]);

  const submit = () => {
    if (!exercise || !answer.trim()) return;
    const ok = checkAnswer(exercise, answer);
    setVerdict(ok ? 'ok' : 'bad');
    if (!ok) setShowSolution(true);
    recordAttempt({
      topicId: exercise.topicId,
      correct: ok,
      prompt: exercise.story ?? exercise.input,
      given: answer,
      expected: exercise.answer,
    });
  };

  const stat = topics[topic];

  return (
    <div className="space-y-5">
      <Card title="Generador de ejercicios" subtitle="Elegí tema y dificultad. Cada ejercicio se genera nuevo." icon="🎲">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <span className="label">Tema</span>
            <select className="input w-auto min-w-[220px]" value={topic} onChange={(e) => setTopic(e.target.value)}>
              {generatable.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.number}. {t.title}
                </option>
              ))}
            </select>
          </div>
          <Segmented value={difficulty} onChange={setDifficulty} options={DIFFICULTIES} label="Dificultad" />
          <button className="btn-accent" onClick={generate}>
            🎲 Generar ejercicio
          </button>
        </div>

        {stat && stat.attempts > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-2 sm:max-w-md">
            <Stat value={stat.correct} label="correctas" icon="✅" />
            <Stat value={stat.attempts - stat.correct} label="errores" icon="❌" />
            <Stat value={`${Math.round((stat.correct / stat.attempts) * 100)}%`} label="aciertos" />
          </div>
        )}
      </Card>

      {exercise && (
        <Card
          title="Ejercicio"
          icon="✍"
          actions={
            <>
              <Chip tone="accent">{DIFFICULTIES.find((d) => d.value === exercise.difficulty)?.label}</Chip>
              <button className="btn-ghost" onClick={generate}>Otro</button>
            </>
          }
        >
          <p className="text-[15.5px] text-ink-300">{exercise.prompt}</p>

          {exercise.story && (
            <p className="mt-2 rounded-lg border border-ink-800 bg-ink-950/60 px-4 py-3 text-[15px] leading-relaxed text-ink-200">
              {exercise.story}
            </p>
          )}

          <div className="mt-3 text-2xl text-ink-50">
            <ExerciseStatement exercise={exercise} />
          </div>

          <div className="mt-5">
            <MathInput
              value={answer}
              onChange={setAnswer}
              onSubmit={submit}
              label="Tu respuesta"
              placeholder={exercise.kind === 'system' ? 'Por ejemplo: x = 6, y = 4' : 'Escribí tu resultado'}
              showPalette={false}
              submitLabel="Comprobar"
              requireValid={false}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button className="btn-ghost" onClick={() => setShowSolution((s) => !s)}>
                {showSolution ? 'Ocultar resolución' : 'No sé cómo seguir'}
              </button>
            </div>
          </div>

          {verdict === 'ok' && (
            <div className="mt-4">
              <Callout tone="good" title="¡Correcto! 🎉">
                La respuesta es {exercise.answer}. Tocá "Otro" para seguir practicando, o subí la dificultad.
              </Callout>
            </div>
          )}
          {verdict === 'bad' && (
            <div className="mt-4">
              <Callout tone="bad" title="No pasa nada. Veamos por qué…">
                Tu respuesta fue <strong>{answer}</strong> y la correcta es <strong>{exercise.answer}</strong>. Mirá la
                resolución de abajo paso a paso, y prestá atención al paso donde tu razonamiento se separó del que
                aparece ahí. Ese es el punto exacto que hay que reforzar.
              </Callout>
            </div>
          )}

          {showSolution && <ExerciseSolution exercise={exercise} />}
        </Card>
      )}

      {!exercise && (
        <Card title="Tu precisión general" icon="📊">
          <p className="text-[15.5px] text-ink-400">
            {accuracy > 0
              ? `Llevás ${accuracy}% de aciertos en total. Generá un ejercicio para seguir practicando.`
              : 'Todavía no resolviste ejercicios. Generá el primero y arrancamos.'}
          </p>
        </Card>
      )}
    </div>
  );
}

function ExerciseStatement({ exercise }: { exercise: Exercise }) {
  if (exercise.kind === 'translate') {
    return <span className="text-xl italic text-ink-100">"{exercise.input}"</span>;
  }
  if (exercise.kind === 'system') {
    return (
      <div className="space-y-1 font-mono">
        <div>(1) {exercise.input}</div>
        <div>(2) {exercise.input2}</div>
      </div>
    );
  }
  const p = parseAny(exercise.input);
  const tex = p.relation ? relationToLatex(p.relation) : p.expression ? nodeToLatex(p.expression) : null;
  return tex ? <Katex tex={tex} fallback={exercise.input} /> : <span className="math">{exercise.input}</span>;
}

function ExerciseSolution({ exercise }: { exercise: Exercise }) {
  const solution = useMemo<Solution | null>(() => {
    try {
      const p = parseAny(exercise.input);
      switch (exercise.kind) {
        case 'equation':
        case 'inequality':
        case 'word':
          return p.relation ? solveRelation(p.relation) : null;
        case 'system': {
          const p2 = parseAny(exercise.input2 ?? '');
          return p.relation && p2.relation ? solveSystem(p.relation, p2.relation) : null;
        }
        case 'simplify':
        case 'expand':
          return p.expression ? safeSimplify(p.expression) : null;
        case 'factor':
          return p.expression ? factor(p.expression) : null;
        default:
          return null;
      }
    } catch {
      return null;
    }
  }, [exercise]);

  if (!solution) {
    return (
      <div className="mt-4">
        <Callout tone="info" title="Respuesta">
          {exercise.answer}
        </Callout>
      </div>
    );
  }

  return (
    <div className="mt-5 border-t border-ink-800 pt-5">
      <p className="label">Resolución paso a paso</p>
      <StepPlayer solution={solution} autoRevealAll />
    </div>
  );
}
