/** Piezas de interfaz reutilizables. Sin dependencias externas. */

import { useId, type ReactNode } from 'react';

export function Card({
  title,
  subtitle,
  icon,
  actions,
  children,
  className = '',
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-4 border-b border-ink-800 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-[15.5px] font-semibold text-ink-100">
              {icon && <span className="text-brand-400">{icon}</span>}
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-[13.5px] text-ink-400">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; hint?: string }[];
  label?: string;
}) {
  return (
    <div>
      {label && <span className="label">{label}</span>}
      <div className="inline-flex flex-wrap gap-1 rounded-lg border border-ink-800 bg-ink-950 p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            title={o.hint}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1.5 text-[15.5px] font-medium transition-colors ${
              value === o.value ? 'bg-brand-600 text-white' : 'text-ink-300 hover:bg-ink-800 hover:text-white'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  format,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
  hint?: string;
}) {
  const id = useId();
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13.5px] font-semibold uppercase tracking-wider text-ink-400">
          {label}
        </label>
        <span className="math rounded bg-ink-800 px-2 py-0.5 text-[15.5px] font-semibold text-brand-300 tabular-nums">
          {format ? format(value) : value}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
      {hint && <p className="mt-1 text-[13px] text-ink-500">{hint}</p>}
    </div>
  );
}

export function ProgressBar({
  value,
  label,
  sublabel,
}: {
  value: number;
  label?: string;
  sublabel?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const tone = v >= 80 ? 'bg-emerald-500' : v >= 50 ? 'bg-brand-500' : v > 0 ? 'bg-accent-500' : 'bg-ink-700';
  return (
    <div>
      {label && (
        <div className="mb-1 flex items-baseline justify-between gap-2 text-[15.5px]">
          <span className="text-ink-200">{label}</span>
          <span className="tabular-nums text-[13.5px] font-semibold text-ink-400">{v}%</span>
        </div>
      )}
      <div className="h-2 overflow-hidden rounded-full bg-ink-800">
        <div className={`h-full rounded-full transition-all duration-500 ${tone}`} style={{ width: `${v}%` }} />
      </div>
      {sublabel && <p className="mt-1 text-[13px] text-ink-500">{sublabel}</p>}
    </div>
  );
}

export type CalloutTone = 'info' | 'warn' | 'good' | 'bad' | 'idea';

const TONES: Record<CalloutTone, { box: string; icon: string; label: string }> = {
  info: { box: 'border-brand-800/70 bg-brand-900/20 text-brand-100', icon: 'ℹ', label: 'Dato' },
  idea: { box: 'border-accent-600/40 bg-accent-500/10 text-accent-400', icon: '◆', label: 'Idea clave' },
  warn: { box: 'border-amber-700/50 bg-amber-900/20 text-amber-200', icon: '⚠', label: 'Ojo con esto' },
  good: { box: 'border-emerald-700/50 bg-emerald-900/20 text-emerald-200', icon: '✓', label: 'Correcto' },
  bad: { box: 'border-rose-800/60 bg-rose-900/20 text-rose-200', icon: '✕', label: 'Revisá esto' },
};

export function Callout({
  tone = 'info',
  title,
  children,
}: {
  tone?: CalloutTone;
  title?: ReactNode;
  children: ReactNode;
}) {
  const t = TONES[tone];
  return (
    <div className={`rounded-lg border px-4 py-3 text-[15.5px] leading-relaxed ${t.box}`}>
      {title && (
        <p className="mb-1 flex items-center gap-2 font-semibold">
          <span aria-hidden>{t.icon}</span>
          {title}
        </p>
      )}
      <div className="text-[15px] leading-relaxed opacity-95">{children}</div>
    </div>
  );
}

export function Chip({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'brand' | 'accent' }) {
  const tones = {
    default: 'border-ink-700 bg-ink-900 text-ink-300',
    brand: 'border-brand-700 bg-brand-900/40 text-brand-200',
    accent: 'border-accent-600/50 bg-accent-500/10 text-accent-400',
  };
  return <span className={`chip ${tones[tone]}`}>{children}</span>;
}

export function Stat({ value, label, icon }: { value: ReactNode; label: string; icon?: string }) {
  return (
    <div className="rounded-lg border border-ink-800 bg-ink-950/60 px-3 py-3 text-center">
      <div className="text-xl font-bold tabular-nums text-ink-50">
        {icon && <span className="mr-1 text-[17.5px]">{icon}</span>}
        {value}
      </div>
      <div className="mt-0.5 text-[13px] uppercase tracking-wide text-ink-500">{label}</div>
    </div>
  );
}

export function EmptyState({ icon = '◇', title, children }: { icon?: string; title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-ink-800 px-6 py-10 text-center">
      <div className="text-3xl text-ink-700">{icon}</div>
      <p className="mt-2 text-[15.5px] font-medium text-ink-300">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-[13.5px] text-ink-500">{children}</div>}
    </div>
  );
}

/**
 * Texto con formato mínimo: **negrita**, `código` y saltos de párrafo.
 * Evitamos traer una librería de markdown entera para tres reglas.
 */
export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const paragraphs = text.split('\n\n');
  return (
    <div className={`space-y-2.5 ${className}`}>
      {paragraphs.map((p, i) => (
        <p key={i} className="text-[15px] leading-relaxed text-ink-300">
          {renderInline(p)}
        </p>
      ))}
    </div>
  );
}

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(...splitLines(text.slice(last, m.index), key++));
    const token = m[0];
    if (token.startsWith('**')) {
      parts.push(
        <strong key={`b${key++}`} className="font-semibold text-ink-100">
          {token.slice(2, -2)}
        </strong>,
      );
    } else {
      parts.push(
        <code key={`c${key++}`} className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-[14px] text-brand-200">
          {token.slice(1, -1)}
        </code>,
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(...splitLines(text.slice(last), key++));
  return parts;
}

function splitLines(text: string, key: number): ReactNode[] {
  const lines = text.split('\n');
  return lines.flatMap((l, i) => (i === 0 ? [l] : [<br key={`br${key}-${i}`} />, l]));
}
