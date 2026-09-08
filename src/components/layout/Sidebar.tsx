/** Panel izquierdo: menú de contenidos + herramientas transversales. */

import { TOPICS } from '../../content/topics';
import { useProgress } from '../../state/ProgressContext';
import type { Route } from '../../routes';

const TOOLS: { route: Route; label: string; icon: string }[] = [
  { route: { kind: 'tutor' }, label: 'Profe Álgebra', icon: '🤖' },
  { route: { kind: 'practice' }, label: 'Ejercicios', icon: '🎲' },
  { route: { kind: 'errors' }, label: 'Detector de errores', icon: '🔍' },
  { route: { kind: 'explore' }, label: 'Explorar', icon: '🎛' },
  { route: { kind: 'glossary' }, label: 'Glosario', icon: '📚' },
  { route: { kind: 'progress' }, label: 'Mi progreso', icon: '📊' },
];

function MasteryDot({ value }: { value: number }) {
  const tone = value >= 80 ? 'bg-emerald-500' : value >= 40 ? 'bg-brand-500' : value > 0 ? 'bg-accent-500' : 'bg-ink-700';
  return <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone}`} title={`${value}% de dominio`} />;
}

export function Sidebar({
  route,
  onNavigate,
}: {
  route: Route;
  onNavigate: (r: Route) => void;
}) {
  const { mastery } = useProgress();

  const isActive = (r: Route) =>
    r.kind === route.kind && (r.kind !== 'topic' || route.kind !== 'topic' || r.id === route.id);

  return (
    <nav className="flex h-full flex-col gap-6 overflow-y-auto px-3 py-4">
      <button onClick={() => onNavigate({ kind: 'home' })} className="px-2 text-left">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 font-serif text-xl italic text-white">
            x
          </span>
          <div>
            <p className="text-[15.5px] font-bold leading-tight text-ink-50">Álgebra Lab</p>
            <p className="text-[12px] leading-tight text-ink-500">Entendé, no solo resuelvas</p>
          </div>
        </div>
      </button>

      <div>
        <p className="px-2 pb-2 text-[12px] font-semibold uppercase tracking-widest text-ink-600">Contenidos</p>
        <ul className="space-y-0.5">
          {TOPICS.map((t) => {
            const active = route.kind === 'topic' && route.id === t.id;
            return (
              <li key={t.id}>
                <button
                  onClick={() => onNavigate({ kind: 'topic', id: t.id })}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[15px] transition-colors ${
                    active ? 'bg-brand-600/15 text-brand-200' : 'text-ink-300 hover:bg-ink-800/60 hover:text-white'
                  }`}
                >
                  <span className="w-4 shrink-0 text-right text-[12px] tabular-nums text-ink-600">{t.number}</span>
                  <span className="w-4 shrink-0 text-center text-ink-500">{t.icon}</span>
                  <span className="min-w-0 flex-1 truncate">{t.title}</span>
                  <MasteryDot value={mastery(t.id)} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <p className="px-2 pb-2 text-[12px] font-semibold uppercase tracking-widest text-ink-600">Herramientas</p>
        <ul className="space-y-0.5">
          {TOOLS.map((t) => (
            <li key={t.label}>
              <button
                onClick={() => onNavigate(t.route)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[15px] transition-colors ${
                  isActive(t.route) ? 'bg-brand-600/15 text-brand-200' : 'text-ink-300 hover:bg-ink-800/60 hover:text-white'
                }`}
              >
                <span className="w-4 shrink-0 text-center">{t.icon}</span>
                <span className="truncate">{t.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-auto px-2 pb-2 text-[12px] leading-relaxed text-ink-600">
        Todo funciona sin conexión. Tu progreso se guarda solo en este navegador.
      </p>
    </nav>
  );
}
