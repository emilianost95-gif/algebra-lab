/**
 * Campo de entrada para expresiones matemáticas.
 *
 * Valida mientras se escribe y muestra una vista previa renderizada. La idea es que
 * el estudiante vea inmediatamente si la app entendió lo mismo que él quiso escribir:
 * la mitad de los "no me funciona" son en realidad expresiones mal tipeadas.
 */

import { useMemo, useRef } from 'react';
import { tryParseAny } from '../../engine/parser';
import { nodeToLatex, relationToLatex } from '../../engine/printer';
import { Katex } from './Katex';

const PALETTE = ['x', 'y', '(', ')', '+', '−', '×', '÷', '^', '=', '<', '>', '≤', '≥'];
const PALETTE_MAP: Record<string, string> = { '−': '-', '×': '*', '÷': '/', '≤': '<=', '≥': '>=' };

export function MathInput({
  value,
  onChange,
  onSubmit,
  placeholder = 'Escribí una expresión, por ejemplo 3x + 5 = 20',
  label,
  examples,
  showPalette = true,
  autoFocus,
  submitLabel = 'Resolver',
  requireValid = true,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  label?: string;
  examples?: string[];
  showPalette?: boolean;
  autoFocus?: boolean;
  submitLabel?: string;
  /** si es false, se puede enviar aunque la expresión no sea válida (respuestas libres) */
  requireValid?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => tryParseAny(value), [value]);
  const preview = useMemo(() => {
    if (!value.trim() || !parsed.ok) return null;
    if (parsed.relation) return relationToLatex(parsed.relation);
    if (parsed.expression) return nodeToLatex(parsed.expression);
    return null;
  }, [parsed, value]);

  const insert = (token: string) => {
    const real = PALETTE_MAP[token] ?? token;
    const el = ref.current;
    if (!el) {
      onChange(value + real);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + real + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + real.length, start + real.length);
    });
  };

  return (
    <div>
      {label && <span className="label">{label}</span>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          ref={ref}
          autoFocus={autoFocus}
          className="input font-mono"
          value={value}
          placeholder={placeholder}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onSubmit) onSubmit();
          }}
        />
        {onSubmit && (
          <button
            type="button"
            className="btn-primary shrink-0"
            onClick={onSubmit}
            disabled={!value.trim() || (requireValid && !parsed.ok)}
          >
            {submitLabel}
          </button>
        )}
      </div>

      {showPalette && (
        <div className="mt-2 flex flex-wrap gap-1">
          {PALETTE.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => insert(p)}
              className="h-10 w-10 rounded-md border border-ink-800 bg-ink-900 font-mono text-[17px] text-ink-300 transition-colors hover:border-brand-600 hover:text-white"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      <div className="mt-2 min-h-[1.5rem] text-[15.5px]">
        {value.trim() && !parsed.ok && requireValid && (
          <p className="text-rose-300">
            <span className="mr-1">✕</span>
            {(parsed as { error: string }).error}
          </p>
        )}
        {preview && (
          <p className="flex items-center gap-2 text-ink-400">
            <span className="text-[13px] uppercase tracking-wider text-ink-600">Entendí</span>
            <span className="text-ink-100">
              <Katex tex={preview} />
            </span>
          </p>
        )}
      </div>

      {examples && examples.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[13px] uppercase tracking-wider text-ink-600">Probá con</span>
          {examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => onChange(ex)}
              className="rounded-md border border-ink-800 bg-ink-900 px-2 py-1 font-mono text-[13.5px] text-ink-300 transition-colors hover:border-brand-600 hover:text-white"
            >
              {ex}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
