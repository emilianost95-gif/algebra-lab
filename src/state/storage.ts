/**
 * Persistencia en localStorage.
 *
 * Se envuelve todo en try/catch porque el navegador puede tener el almacenamiento
 * bloqueado (modo incógnito estricto, cookies deshabilitadas). En ese caso la app
 * sigue funcionando: simplemente no recuerda el progreso entre sesiones.
 */

const PREFIX = 'algebra-lab:';

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as object) } as T;
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* almacenamiento no disponible: seguimos sin persistir */
  }
}

export function clear(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignorar */
  }
}

/** Fecha local en formato AAAA-MM-DD, para la racha de estudio. */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  const da = Date.UTC(ay!, am! - 1, ad!);
  const db = Date.UTC(by!, bm! - 1, bd!);
  return Math.round((db - da) / 86400000);
}
