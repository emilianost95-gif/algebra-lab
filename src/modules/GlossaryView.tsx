/** Glosario interactivo con buscador. */

import { useMemo, useState } from 'react';
import { Card, Chip, EmptyState } from '../components/ui';
import { GLOSSARY } from '../content/glossary';
import { normalizeText } from '../engine/words';
import { getTopic } from '../content/topics';

export function GlossaryView({ onGoToTopic }: { onGoToTopic: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(GLOSSARY[0]?.term ?? null);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return GLOSSARY;
    return GLOSSARY.filter(
      (t) => normalizeText(t.term).includes(q) || normalizeText(t.short).includes(q) || normalizeText(t.definition).includes(q),
    );
  }, [query]);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-ink-50">Glosario</h1>
        <p className="mt-1 text-[15.5px] text-ink-400">
          Cada término con su definición en criollo, un ejemplo y, cuando ayuda, una imagen mental.
        </p>
      </header>

      <input
        className="input"
        placeholder="Buscar un término… (coeficiente, pendiente, despejar…)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {filtered.length === 0 ? (
        <EmptyState title="No encontré ese término">
          Probá con una palabra más corta, o preguntale a Profe Álgebra.
        </EmptyState>
      ) : (
        <div className="space-y-2">
          {filtered.map((t) => {
            const isOpen = open === t.term;
            return (
              <div key={t.term} className="card overflow-hidden">
                <button
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-ink-800/40"
                  onClick={() => setOpen(isOpen ? null : t.term)}
                >
                  <div className="min-w-0">
                    <p className="text-[15.5px] font-semibold text-ink-50">{t.term}</p>
                    <p className="truncate text-[13.5px] text-ink-400">{t.short}</p>
                  </div>
                  <span className={`shrink-0 text-ink-500 transition-transform ${isOpen ? 'rotate-90' : ''}`}>›</span>
                </button>

                {isOpen && (
                  <div className="animate-fade-up space-y-3 border-t border-ink-800 px-4 py-4">
                    <p className="text-[15px] leading-relaxed text-ink-300">{t.definition}</p>

                    <div className="rounded-lg border border-ink-800 bg-ink-950/60 px-3 py-2">
                      <p className="text-[12px] uppercase tracking-wider text-ink-600">Ejemplo</p>
                      <p className="math mt-0.5 text-[15.5px] text-ink-100">{t.example}</p>
                    </div>

                    {t.visual && (
                      <div className="rounded-lg border border-accent-600/30 bg-accent-500/[0.07] px-3 py-2">
                        <p className="text-[12px] uppercase tracking-wider text-accent-500">Imagen mental</p>
                        <p className="mt-0.5 text-[15px] text-accent-100/85">{t.visual}</p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {t.related?.map((r) => (
                        <button key={r} onClick={() => { setOpen(r); setQuery(''); }}>
                          <Chip>{r}</Chip>
                        </button>
                      ))}
                      {t.topicId && (
                        <button className="btn-ghost text-[13.5px]" onClick={() => onGoToTopic(t.topicId!)}>
                          📖 {getTopic(t.topicId)?.title}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Card title="¿Falta algún término?" icon="✎">
        <p className="text-[15px] text-ink-400">
          El glosario vive en <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-[13.5px]">src/content/glossary.ts</code>.
          Agregar uno nuevo es sumar un objeto a ese arreglo: la app lo muestra sola, sin tocar ningún componente.
        </p>
      </Card>
    </div>
  );
}
