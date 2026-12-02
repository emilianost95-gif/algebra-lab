import { useCallback, useEffect, useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { hashToRoute, routeToHash, routeTitle, type Route } from './routes';
import { getTopic, TOPICS } from './content/topics';
import { HomeView } from './modules/HomeView';
import { TopicView } from './modules/TopicView';
import { TutorView } from './modules/TutorView';
import { GlossaryView } from './modules/GlossaryView';
import { ProgressView } from './modules/ProgressView';
import { ExplorerPanel } from './modules/ExplorerPanel';
import { ErrorDetectorPanel } from './modules/ErrorDetectorPanel';
import { PracticePanel } from './modules/PracticePanel';
import { SolverPanel } from './modules/SolverPanel';
import { EmptyState } from './components/ui';

export default function App() {
  const [route, setRoute] = useState<Route>(() => hashToRoute(window.location.hash));
  const [menuOpen, setMenuOpen] = useState(false);

  // Sincronizamos estado <-> hash en las dos direcciones.
  useEffect(() => {
    const onHash = () => setRoute(hashToRoute(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((r: Route) => {
    window.location.hash = routeToHash(r);
    setRoute(r);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  const topic = route.kind === 'topic' ? getTopic(route.id) : undefined;

  return (
    <div className="flex min-h-full">
      {/* --------------------------- panel izquierdo --------------------------- */}
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-ink-800 bg-ink-900/40 lg:block">
        <Sidebar route={route} onNavigate={navigate} />
      </aside>

      {/* cajón lateral en móvil */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-ink-800 bg-ink-900 shadow-2xl">
            <Sidebar route={route} onNavigate={navigate} />
          </aside>
        </div>
      )}

      {/* ------------------------------ contenido ------------------------------ */}
      <div className="flex min-w-0 flex-1 flex-col lg:ml-72">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-ink-800 bg-ink-950/85 px-4 py-3 backdrop-blur">
          <button
            className="btn-ghost px-2 py-1.5 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menú"
          >
            ☰
          </button>
          <div className="min-w-0">
            <p className="truncate text-[15.5px] font-semibold text-ink-100">
              {topic ? topic.title : routeTitle(route)}
            </p>
            {topic && <p className="truncate text-[13px] text-ink-500">{topic.tagline}</p>}
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <button className="btn-ghost px-2.5 py-1.5 text-[13.5px]" onClick={() => navigate({ kind: 'tutor' })} title="Profe Álgebra">
              🤖 <span className="hidden sm:inline">Profe</span>
            </button>
            <button className="btn-ghost px-2.5 py-1.5 text-[13.5px]" onClick={() => navigate({ kind: 'practice' })} title="Ejercicios">
              🎲 <span className="hidden sm:inline">Ejercicios</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6">
          <View route={route} navigate={navigate} />
        </main>

        <footer className="border-t border-ink-800 px-4 py-6 text-center text-[13px] text-ink-600">
          Álgebra Lab · Entiende las matemáticas, no solo las resuelvas ·{' '}
          <button className="underline hover:text-ink-400" onClick={() => navigate({ kind: 'glossary' })}>
            Glosario
          </button>{' '}
          ·{' '}
          <button className="underline hover:text-ink-400" onClick={() => navigate({ kind: 'progress' })}>
            Mi progreso
          </button>
          <p className="firma-autor mt-2">© 2026 Emiliano Santo Tomás</p>
        </footer>
      </div>
    </div>
  );
}

function View({ route, navigate }: { route: Route; navigate: (r: Route) => void }) {
  const goToTopic = (id: string) => navigate({ kind: 'topic', id });

  switch (route.kind) {
    case 'home':
      return <HomeView onNavigate={navigate} />;

    case 'topic': {
      const topic = getTopic(route.id);
      if (!topic) {
        return (
          <EmptyState title="Ese tema no existe">
            Elegí uno del menú de la izquierda. Hay {TOPICS.length} disponibles.
          </EmptyState>
        );
      }
      return <TopicView topic={topic} />;
    }

    case 'tutor':
      return (
        <TutorView
          onGoToTopic={goToTopic}
          onGoToSolver={(expr) => navigate({ kind: 'solver', expr })}
        />
      );

    case 'glossary':
      return <GlossaryView onGoToTopic={goToTopic} />;

    case 'progress':
      return <ProgressView onGoToTopic={goToTopic} />;

    case 'explore':
      return (
        <div className="space-y-5">
          <header>
            <h1 className="text-2xl font-bold text-ink-50">Explorar</h1>
            <p className="mt-1 text-[15.5px] text-ink-400">
              Sin ejercicios y sin respuestas correctas. Mové los controles y mirá qué cambia: así se construye la
              intuición.
            </p>
          </header>
          <ExplorerPanel />
        </div>
      );

    case 'errors':
      return (
        <div className="space-y-5">
          <header>
            <h1 className="text-2xl font-bold text-ink-50">Detector de errores</h1>
            <p className="mt-1 text-[15.5px] text-ink-400">
              Resolvés vos, renglón por renglón. Yo reviso cada paso e identifico el error concreto si lo hay.
            </p>
          </header>
          <ErrorDetectorPanel />
        </div>
      );

    case 'practice':
      return (
        <div className="space-y-5">
          <header>
            <h1 className="text-2xl font-bold text-ink-50">Ejercicios</h1>
            <p className="mt-1 text-[15.5px] text-ink-400">
              Elegí tema y dificultad. Si errás, te muestro la resolución completa del ejercicio que fallaste.
            </p>
          </header>
          <PracticePanel />
        </div>
      );

    case 'solver':
      return (
        <div className="space-y-5">
          <header>
            <h1 className="text-2xl font-bold text-ink-50">Resolutor paso a paso</h1>
            <p className="mt-1 text-[15.5px] text-ink-400">Cualquier ecuación o inecuación de primer grado.</p>
          </header>
          <SolverPanel initial={route.expr ?? ''} />
        </div>
      );
  }
}
