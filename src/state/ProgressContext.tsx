/**
 * Estado de progreso del estudiante.
 *
 * Se guarda solo en el navegador (localStorage): no hay servidor, no hay cuentas,
 * no se envía nada a ninguna parte. Es privado por diseño.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { clear, daysBetween, load, save, today } from './storage';
import { TOPICS } from '../content/topics';

export interface TopicStat {
  attempts: number;
  correct: number;
  /** timestamp del último intento */
  lastAt: number;
  /** si el estudiante abrió la lección */
  visited: boolean;
}

export interface AttemptRecord {
  topicId: string;
  correct: boolean;
  at: number;
  prompt: string;
  given?: string;
  expected?: string;
}

export interface ProgressState {
  topics: Record<string, TopicStat>;
  history: AttemptRecord[];
  streakCurrent: number;
  streakBest: number;
  lastDay: string;
  totalCorrect: number;
  totalWrong: number;
}

const EMPTY: ProgressState = {
  topics: {},
  history: [],
  streakCurrent: 0,
  streakBest: 0,
  lastDay: '',
  totalCorrect: 0,
  totalWrong: 0,
};

interface ProgressApi extends ProgressState {
  recordAttempt: (r: Omit<AttemptRecord, 'at'>) => void;
  markVisited: (topicId: string) => void;
  reset: () => void;
  /** 0..100 de dominio de un tema */
  mastery: (topicId: string) => number;
  /** dominio agregado por área temática */
  areas: { label: string; value: number; topics: string[] }[];
  accuracy: number;
  completedTopics: number;
  /** temas con peor desempeño, para recomendar práctica */
  weakest: { topicId: string; title: string; mastery: number }[];
}

const Ctx = createContext<ProgressApi | null>(null);

const AREAS: { label: string; topics: string[] }[] = [
  { label: 'Álgebra básica', topics: ['conceptos-basicos', 'lenguaje-algebraico', 'variables-constantes', 'terminos', 'expresiones'] },
  { label: 'Operaciones', topics: ['reduccion', 'distributiva', 'productos-notables'] },
  { label: 'Ecuaciones', topics: ['ecuaciones', 'inecuaciones', 'sistemas', 'problemas'] },
  { label: 'Factorización', topics: ['factorizacion'] },
  { label: 'Funciones', topics: ['funciones', 'plano-cartesiano'] },
];

/** Cuántas respuestas correctas se consideran "tema dominado". */
const TARGET_CORRECT = 8;

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(() => load('progress', EMPTY));

  useEffect(() => {
    save('progress', state);
  }, [state]);

  const touchStreak = useCallback((prev: ProgressState): ProgressState => {
    const t = today();
    if (prev.lastDay === t) return prev;
    const gap = prev.lastDay ? daysBetween(prev.lastDay, t) : 999;
    const current = gap === 1 ? prev.streakCurrent + 1 : 1;
    return {
      ...prev,
      lastDay: t,
      streakCurrent: current,
      streakBest: Math.max(prev.streakBest, current),
    };
  }, []);

  const recordAttempt = useCallback(
    (r: Omit<AttemptRecord, 'at'>) => {
      setState((prev) => {
        const base = touchStreak(prev);
        const stat = base.topics[r.topicId] ?? { attempts: 0, correct: 0, lastAt: 0, visited: true };
        const record: AttemptRecord = { ...r, at: Date.now() };
        return {
          ...base,
          topics: {
            ...base.topics,
            [r.topicId]: {
              ...stat,
              attempts: stat.attempts + 1,
              correct: stat.correct + (r.correct ? 1 : 0),
              lastAt: record.at,
              visited: true,
            },
          },
          history: [record, ...base.history].slice(0, 200),
          totalCorrect: base.totalCorrect + (r.correct ? 1 : 0),
          totalWrong: base.totalWrong + (r.correct ? 0 : 1),
        };
      });
    },
    [touchStreak],
  );

  const markVisited = useCallback((topicId: string) => {
    setState((prev) => {
      if (prev.topics[topicId]?.visited) return prev;
      return {
        ...prev,
        topics: {
          ...prev.topics,
          [topicId]: { ...{ attempts: 0, correct: 0, lastAt: Date.now() }, ...prev.topics[topicId], visited: true },
        },
      };
    });
  }, []);

  const reset = useCallback(() => {
    clear('progress');
    setState(EMPTY);
  }, []);

  const mastery = useCallback(
    (topicId: string): number => {
      const s = state.topics[topicId];
      if (!s) return 0;
      const visitBonus = s.visited ? 10 : 0;
      if (s.attempts === 0) return visitBonus;
      const volume = Math.min(1, s.correct / TARGET_CORRECT);
      const acc = s.correct / s.attempts;
      // El volumen manda, pero la precisión modula: acertar 8 de 8 vale más que 8 de 30.
      return Math.min(100, Math.round(visitBonus + 90 * volume * (0.55 + 0.45 * acc)));
    },
    [state.topics],
  );

  const api = useMemo<ProgressApi>(() => {
    const totals = state.totalCorrect + state.totalWrong;
    const weakest = TOPICS.map((t) => ({ topicId: t.id, title: t.title, mastery: mastery(t.id) }))
      .filter((t) => (state.topics[t.topicId]?.attempts ?? 0) > 0 && t.mastery < 70)
      .sort((a, b) => a.mastery - b.mastery)
      .slice(0, 3);

    return {
      ...state,
      recordAttempt,
      markVisited,
      reset,
      mastery,
      accuracy: totals ? Math.round((state.totalCorrect / totals) * 100) : 0,
      completedTopics: TOPICS.filter((t) => mastery(t.id) >= 80).length,
      weakest,
      areas: AREAS.map((a) => ({
        label: a.label,
        topics: a.topics,
        value: Math.round(a.topics.reduce((acc, id) => acc + mastery(id), 0) / a.topics.length),
      })),
    };
  }, [state, recordAttempt, markVisited, reset, mastery]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useProgress(): ProgressApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useProgress debe usarse dentro de <ProgressProvider>');
  return ctx;
}
