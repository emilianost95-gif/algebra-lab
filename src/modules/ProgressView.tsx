/** Dashboard de progreso: dominio por área, racha, aciertos y temas a reforzar. */

import { Card, ProgressBar, Stat, EmptyState, Chip } from '../components/ui';
import { useProgress } from '../state/ProgressContext';
import { TOPICS } from '../content/topics';

export function ProgressView({ onGoToTopic }: { onGoToTopic: (id: string) => void }) {
  const p = useProgress();
  const totalAttempts = p.totalCorrect + p.totalWrong;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-50">Mi progreso</h1>
          <p className="mt-1 text-[15.5px] text-ink-400">
            Todo se guarda solo en este navegador. No hay cuentas ni servidores: es información tuya y nada más.
          </p>
        </div>
        {totalAttempts > 0 && (
          <button
            className="btn-ghost text-[13.5px]"
            onClick={() => {
              if (confirm('¿Seguro que querés borrar todo tu progreso? No se puede deshacer.')) p.reset();
            }}
          >
            Borrar mi progreso
          </button>
        )}
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat value={p.streakCurrent} label="racha de días" icon="🔥" />
        <Stat value={p.totalCorrect} label="correctas" icon="✅" />
        <Stat value={p.totalWrong} label="errores" icon="❌" />
        <Stat value={`${p.accuracy}%`} label="aciertos" icon="🎯" />
      </div>

      <Card title="Dominio por área" subtitle="Se calcula con la cantidad de aciertos y tu porcentaje de precisión." icon="📊">
        <div className="space-y-4">
          {p.areas.map((a) => (
            <ProgressBar key={a.label} label={a.label} value={a.value} />
          ))}
        </div>
      </Card>

      {p.weakest.length > 0 && (
        <Card title="Temas para reforzar" subtitle="Los que más se te complican ahora mismo." icon="🎯">
          <div className="space-y-3">
            {p.weakest.map((w) => (
              <button
                key={w.topicId}
                onClick={() => onGoToTopic(w.topicId)}
                className="w-full rounded-lg border border-ink-800 bg-ink-950/50 px-4 py-3 text-left transition-colors hover:border-brand-600"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[15.5px] font-medium text-ink-100">{w.title}</span>
                  <span className="text-[13.5px] tabular-nums text-ink-500">{w.mastery}%</span>
                </div>
                <div className="mt-2">
                  <ProgressBar value={w.mastery} />
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      <Card title="Detalle por tema" subtitle={`${p.completedTopics} de ${TOPICS.length} temas dominados`} icon="📚">
        <div className="space-y-2">
          {TOPICS.map((t) => {
            const s = p.topics[t.id];
            const m = p.mastery(t.id);
            return (
              <button
                key={t.id}
                onClick={() => onGoToTopic(t.id)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-ink-800/40"
              >
                <span className="w-6 shrink-0 text-center text-[13.5px] tabular-nums text-ink-600">{t.number}</span>
                <span className="w-8 shrink-0 text-center text-ink-500">{t.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15.5px] text-ink-200">{t.title}</span>
                  <span className="mt-1 block">
                    <ProgressBar value={m} />
                  </span>
                </span>
                <span className="w-24 shrink-0 text-right text-[13px] text-ink-500">
                  {s?.attempts ? `${s.correct}/${s.attempts}` : 'sin practicar'}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="Últimos ejercicios" icon="🕘">
        {p.history.length === 0 ? (
          <EmptyState title="Todavía no hay historial">
            Cuando resuelvas ejercicios en el modo Inténtalo tú o en el generador, van a aparecer acá.
          </EmptyState>
        ) : (
          <ul className="space-y-2">
            {p.history.slice(0, 12).map((h, i) => (
              <li key={i} className="flex items-start gap-3 rounded-lg border border-ink-800 bg-ink-950/50 px-3 py-2">
                <span className={h.correct ? 'text-emerald-400' : 'text-rose-400'}>{h.correct ? '✓' : '✕'}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] text-ink-200">{h.prompt}</p>
                  <p className="text-[13px] text-ink-500">
                    {h.given && <>Tu respuesta: <span className="font-mono">{h.given}</span></>}
                    {!h.correct && h.expected && <> · Correcta: <span className="font-mono">{h.expected}</span></>}
                  </p>
                </div>
                <Chip>{TOPICS.find((t) => t.id === h.topicId)?.title ?? h.topicId}</Chip>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
