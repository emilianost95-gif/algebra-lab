/**
 * Vista de un tema: la teoría y, debajo, las herramientas interactivas que le corresponden.
 *
 * Qué herramientas aparecen lo decide el propio tema (campo `tools` en content/topics.ts),
 * así que agregar un tema nuevo no requiere tocar este archivo.
 */

import { useEffect } from 'react';
import type { LessonBlock, Topic, ToolId } from '../content/topics';
import { Callout, Card, Chip } from '../components/ui';
import { Katex } from '../components/math/Katex';
import { useProgress } from '../state/ProgressContext';
import { SolverPanel } from './SolverPanel';
import { SimplifierPanel } from './SimplifierPanel';
import { TranslatorPanel } from './TranslatorPanel';
import { SystemPanel } from './SystemPanel';
import { FactorPanel } from './FactorPanel';
import { ExplorerPanel } from './ExplorerPanel';
import { PlanePanel } from './PlanePanel';
import { NumberLinePanel } from './NumberLinePanel';
import { ErrorDetectorPanel } from './ErrorDetectorPanel';
import { PracticePanel } from './PracticePanel';
import { ProgressBar } from '../components/ui';

export function TopicView({ topic }: { topic: Topic }) {
  const { markVisited, mastery } = useProgress();

  useEffect(() => {
    markVisited(topic.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [topic.id, markVisited]);

  return (
    <div className="space-y-5">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600/15 text-xl text-brand-400">
            {topic.icon}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] uppercase tracking-widest text-ink-500">Tema {topic.number} de 15</p>
            <h1 className="text-2xl font-bold text-ink-50">{topic.title}</h1>
          </div>
        </div>
        <p className="mt-2 text-[15.5px] text-ink-400">{topic.tagline}</p>
        <div className="mt-3 max-w-xs">
          <ProgressBar value={mastery(topic.id)} label="Tu avance en este tema" />
        </div>
      </header>

      <Card title="Teoría" subtitle="Leelo una vez antes de practicar. Son cinco minutos." icon="📖">
        <div className="space-y-4">
          {topic.lesson.map((b, i) => (
            <LessonBlockView key={i} block={b} />
          ))}
        </div>
      </Card>

      {topic.tools.map((tool) => (
        <ToolRenderer key={tool} tool={tool} topic={topic} />
      ))}
    </div>
  );
}

function LessonBlockView({ block }: { block: LessonBlock }) {
  switch (block.type) {
    case 'idea':
      return (
        <Callout tone="idea" title={block.title}>
          {block.body}
        </Callout>
      );

    case 'warning':
      return (
        <Callout tone="warn" title={block.title}>
          {block.body}
        </Callout>
      );

    case 'formula':
      return (
        <div className="rounded-lg border border-brand-800/60 bg-brand-950/30 px-4 py-4 text-center">
          {block.title && <p className="mb-2 text-[13px] uppercase tracking-widest text-brand-400">{block.title}</p>}
          <div className="text-xl text-brand-100">
            <Katex tex={toTex(block.math ?? '')} fallback={block.math} />
          </div>
        </div>
      );

    case 'example':
      return (
        <div className="rounded-lg border border-ink-800 bg-ink-950/50 px-4 py-3">
          {block.title && <p className="mb-1 text-[15.5px] font-semibold text-ink-100">{block.title}</p>}
          {block.body && <p className="text-[15px] leading-relaxed text-ink-300">{block.body}</p>}
          {block.math && (
            <div className="mt-2 overflow-x-auto text-lg text-ink-50">
              <Katex tex={toTex(block.math)} fallback={block.math} />
            </div>
          )}
        </div>
      );

    case 'list':
      return (
        <div>
          {block.title && <p className="mb-2 text-[15.5px] font-semibold text-ink-100">{block.title}</p>}
          <ul className="space-y-1.5">
            {block.items?.map((it, i) => (
              <li key={i} className="flex gap-2.5 text-[15px] leading-relaxed text-ink-300">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                <span>{it}</span>
              </li>
            ))}
          </ul>
        </div>
      );

    case 'compare':
      return (
        <div>
          {block.title && <p className="mb-2 text-[15.5px] font-semibold text-ink-100">{block.title}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[15px]">
              <tbody className="divide-y divide-ink-800">
                {block.rows?.map((r, i) => (
                  <tr key={i}>
                    <td className="whitespace-nowrap py-2 pr-4 font-mono text-brand-300">{r.good}</td>
                    {block.rows?.some((x) => x.bad) && (
                      <td className="whitespace-nowrap py-2 pr-4 font-mono text-rose-400/80">{r.bad}</td>
                    )}
                    <td className="py-2 text-ink-400">{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

    default:
      return (
        <div>
          {block.title && <p className="mb-1 text-[15.5px] font-semibold text-ink-100">{block.title}</p>}
          <p className="text-[15px] leading-relaxed text-ink-300">{block.body}</p>
        </div>
      );
  }
}

/** Convierte notación de cuaderno a LaTeX para que se vea bien. */
function toTex(s: string): string {
  return s
    .replace(/²/g, '^{2}')
    .replace(/³/g, '^{3}')
    .replace(/·/g, ' \\cdot ')
    .replace(/±/g, '\\pm ')
    .replace(/≠/g, '\\neq ')
    .replace(/≤/g, '\\le ')
    .replace(/≥/g, '\\ge ');
}

function ToolRenderer({ tool, topic }: { tool: ToolId; topic: Topic }) {
  switch (tool) {
    case 'solver':
      return <SolverPanel topicId={topic.id} examples={topic.examples} initial={topic.examples[0] ?? ''} />;
    case 'simplifier':
      return <SimplifierPanel topicId={topic.id} examples={topic.examples} initial={topic.examples[0] ?? ''} />;
    case 'translator':
      return <TranslatorPanel />;
    case 'system':
      return <SystemPanel topicId={topic.id} />;
    case 'factorizer':
      return <FactorPanel topicId={topic.id} initial={topic.examples[0] ?? 'x^2 + 5x + 6'} />;
    case 'explorer':
      return <ExplorerPanel />;
    case 'plane':
      return <PlanePanel />;
    case 'numberline':
      return <NumberLinePanel />;
    case 'errors':
      return <ErrorDetectorPanel topicId={topic.id} />;
    case 'practice':
      return (
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Chip tone="accent">Practicá este tema</Chip>
          </div>
          <PracticePanel topicId={topic.id} />
        </div>
      );
    default:
      return null;
  }
}
