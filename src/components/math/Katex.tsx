/**
 * Render de LaTeX con KaTeX.
 *
 * Se eligió KaTeX sobre MathJax por velocidad (render síncrono, sin reflows) y por
 * tamaño. Si el LaTeX falla, en vez de romper la app se muestra el texto plano:
 * en una app educativa es preferible una fórmula fea a una pantalla en blanco.
 */

import { useMemo } from 'react';
import katex from 'katex';

export function Katex({
  tex,
  display = false,
  fallback,
  className = '',
}: {
  tex: string;
  display?: boolean;
  fallback?: string;
  className?: string;
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        strict: false,
        output: 'html',
      });
    } catch {
      return null;
    }
  }, [tex, display]);

  if (!html) {
    return <span className={`math ${className}`}>{fallback ?? tex}</span>;
  }
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Una línea de expresión destacada, del tamaño que corresponde a "lo importante de la pantalla". */
export function MathLine({
  tex,
  text,
  tone = 'default',
  size = 'md',
  prefix,
}: {
  tex: string;
  text?: string;
  tone?: 'default' | 'muted' | 'accent' | 'good' | 'bad';
  size?: 'sm' | 'md' | 'lg';
  prefix?: string;
}) {
  const tones = {
    default: 'text-ink-50',
    muted: 'text-ink-400',
    accent: 'text-accent-400',
    good: 'text-emerald-300',
    bad: 'text-rose-300',
  };
  const sizes = { sm: 'text-xl', md: 'text-2xl', lg: 'text-3xl sm:text-4xl' };
  return (
    <div className={`flex flex-wrap items-baseline gap-2 overflow-x-auto ${tones[tone]} ${sizes[size]}`}>
      {prefix && <span className="text-[13.5px] uppercase tracking-wider text-ink-500">{prefix}</span>}
      <Katex tex={tex} fallback={text} />
    </div>
  );
}
