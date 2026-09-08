/**
 * Ruteo mínimo por hash.
 *
 * Se usa hash (#/tema/ecuaciones) en vez de History API a propósito: así el sitio
 * funciona en GitHub Pages y en cualquier hosting estático sin configurar reescrituras,
 * y un F5 en cualquier pantalla no da 404.
 */

export type Route =
  | { kind: 'home' }
  | { kind: 'topic'; id: string }
  | { kind: 'tutor' }
  | { kind: 'glossary' }
  | { kind: 'progress' }
  | { kind: 'explore' }
  | { kind: 'errors' }
  | { kind: 'practice' }
  | { kind: 'solver'; expr?: string };

export function routeToHash(r: Route): string {
  switch (r.kind) {
    case 'home': return '#/';
    case 'topic': return `#/tema/${r.id}`;
    case 'tutor': return '#/profe';
    case 'glossary': return '#/glosario';
    case 'progress': return '#/progreso';
    case 'explore': return '#/explorar';
    case 'errors': return '#/errores';
    case 'practice': return '#/ejercicios';
    case 'solver': return r.expr ? `#/resolver/${encodeURIComponent(r.expr)}` : '#/resolver';
  }
}

export function hashToRoute(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '');
  const [head, ...rest] = clean.split('/');
  switch (head) {
    case 'tema': return rest[0] ? { kind: 'topic', id: rest[0] } : { kind: 'home' };
    case 'profe': return { kind: 'tutor' };
    case 'glosario': return { kind: 'glossary' };
    case 'progreso': return { kind: 'progress' };
    case 'explorar': return { kind: 'explore' };
    case 'errores': return { kind: 'errors' };
    case 'ejercicios': return { kind: 'practice' };
    case 'resolver': return { kind: 'solver', expr: rest[0] ? decodeURIComponent(rest[0]) : undefined };
    default: return { kind: 'home' };
  }
}

export function routeTitle(r: Route): string {
  switch (r.kind) {
    case 'home': return 'Inicio';
    case 'topic': return 'Tema';
    case 'tutor': return 'Profe Álgebra';
    case 'glossary': return 'Glosario';
    case 'progress': return 'Mi progreso';
    case 'explore': return 'Explorar';
    case 'errors': return 'Detector de errores';
    case 'practice': return 'Ejercicios';
    case 'solver': return 'Resolutor';
  }
}
