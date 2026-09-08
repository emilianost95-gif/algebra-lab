/** Pantalla de inicio: entrada rápida al resolutor, avance general y mapa de temas. */

import { Card, ProgressBar, Stat } from '../components/ui';
import { TOPICS } from '../content/topics';
import { useProgress } from '../state/ProgressContext';
import type { Route } from '../routes';
import { SolverPanel } from './SolverPanel';

export function HomeView({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const p = useProgress();
  const started = p.totalCorrect + p.totalWrong > 0;

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-ink-800 bg-gradient-to-br from-brand-950/60 via-ink-900 to-ink-950 p-6 sm:p-8">
        <p className="text-[13px] uppercase tracking-[0.2em] text-brand-400">Laboratorio de álgebra</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-50 sm:text-4xl">Álgebra Lab</h1>
        <p className="mt-1 text-lg text-ink-300">Entiende las matemáticas, no solo las resuelvas.</p>
        <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-ink-400">
          No es una calculadora. Cada paso viene con la operación aplicada a los dos lados, la regla que lo justifica y
          una explicación de por qué está permitido. Podés avanzar de a un paso, pedir pistas, intentar vos primero y
          equivocarte tranquilo: cuando algo sale mal, te explico qué pasó en vez de decirte "incorrecto".
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          <button className="btn-accent" onClick={() => onNavigate({ kind: 'topic', id: 'ecuaciones' })}>
            Empezar por ecuaciones
          </button>
          <button className="btn-ghost" onClick={() => onNavigate({ kind: 'topic', id: 'conceptos-basicos' })}>
            Arrancar desde cero
          </button>
          <button className="btn-ghost" onClick={() => onNavigate({ kind: 'tutor' })}>
            🤖 Preguntarle al Profe
          </button>
        </div>
      </section>

      {started && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat value={p.streakCurrent} label="racha de días" icon="🔥" />
          <Stat value={p.totalCorrect} label="correctas" icon="✅" />
          <Stat value={`${p.accuracy}%`} label="aciertos" icon="🎯" />
          <Stat value={`${p.completedTopics}/${TOPICS.length}`} label="temas dominados" icon="📚" />
        </div>
      )}

      <SolverPanel title="Probalo ahora mismo" examples={['3x + 5 = 20', '2(x + 3) = 14', '3x - 4 = 2x + 8', '2x + 1 > 7']} />

      {started && (
        <Card title="Cómo venís" icon="📊" actions={<button className="btn-ghost text-[13.5px]" onClick={() => onNavigate({ kind: 'progress' })}>Ver detalle</button>}>
          <div className="space-y-4">
            {p.areas.map((a) => (
              <ProgressBar key={a.label} label={a.label} value={a.value} />
            ))}
          </div>
        </Card>
      )}

      <Card title="Los 15 temas" subtitle="Están ordenados: cada uno se apoya en el anterior." icon="🗺">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              onClick={() => onNavigate({ kind: 'topic', id: t.id })}
              className="group rounded-lg border border-ink-800 bg-ink-950/50 p-3 text-left transition-colors hover:border-brand-600"
            >
              <div className="flex items-center gap-2">
                <span className="text-ink-500 group-hover:text-brand-400">{t.icon}</span>
                <span className="text-[15px] font-medium text-ink-100">{t.title}</span>
                <span className="ml-auto text-[12px] tabular-nums text-ink-600">{p.mastery(t.id)}%</span>
              </div>
              <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink-500">{t.tagline}</p>
              <div className="mt-2">
                <ProgressBar value={p.mastery(t.id)} />
              </div>
            </button>
          ))}
        </div>
      </Card>

      <Card title="Qué tiene esta app" icon="◈">
        <ul className="grid gap-3 text-[15px] text-ink-300 sm:grid-cols-2">
          {[
            ['⚖ Resolución paso a paso', 'Con el renglón intermedio que muestra la operación en ambos lados. Ese renglón es donde se entiende todo.'],
            ['🧠 Modo Explícame', 'Cada paso agrega el porqué está permitido, no solo qué se hizo.'],
            ['✍ Modo Inténtalo tú', 'Te pregunta antes de revelar. Si errás, explica el error de esa opción concreta.'],
            ['🔍 Detector de errores', 'Resolvés vos renglón por renglón y la app identifica qué error específico cometiste.'],
            ['🎛 Modo Explorar', 'Deslizadores para mover coeficientes y ver la recta cambiar en vivo.'],
            ['⇄ Traductor', 'Del castellano al álgebra, mostrando qué regla se aplicó en cada pedazo de la frase.'],
            ['📊 Progreso', 'Dominio por área, racha de estudio y los temas que más conviene reforzar.'],
            ['🤖 Profe Álgebra', 'Un asistente que prioriza enseñarte el procedimiento antes que resolverte el ejercicio.'],
          ].map(([title, body]) => (
            <li key={title} className="rounded-lg border border-ink-800 bg-ink-950/40 p-3">
              <p className="font-medium text-ink-100">{title}</p>
              <p className="mt-0.5 text-[14px] leading-relaxed text-ink-400">{body}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
