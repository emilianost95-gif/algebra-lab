/**
 * Pruebas del contenido.
 *
 * El contenido son datos, así que puede romperse sin que TypeScript se entere:
 * un ejemplo mal escrito en un tema haría que esa pantalla muestre un error.
 * Estas pruebas verifican que todo lo que la app va a intentar parsear, parsea.
 */

import { describe, expect, it } from 'vitest';
import { TOPICS } from './topics';
import { GLOSSARY } from './glossary';
import { askTutor, FEATURED_QUESTIONS, TUTOR_KB } from './tutor';
import { tryParseAny } from '../engine/parser';
import { TRANSLATOR_EXAMPLES, textToAlgebra } from '../engine/translator';
import { toPoly, polyToString } from '../engine/poly';
import { parseExpression } from '../engine/parser';

describe('temas', () => {
  it('tiene los 15 temas del programa, numerados y sin ids repetidos', () => {
    expect(TOPICS).toHaveLength(15);
    expect(TOPICS.map((t) => t.number)).toEqual([...Array(15)].map((_, i) => i + 1));
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(15);
  });

  it('todos los ejemplos precargados se pueden parsear', () => {
    for (const t of TOPICS) {
      for (const ex of t.examples) {
        const r = tryParseAny(ex);
        expect(r.ok, `${t.id}: "${ex}" no parsea`).toBe(true);
      }
    }
  });

  it('cada tema tiene teoría y al menos una herramienta', () => {
    for (const t of TOPICS) {
      expect(t.lesson.length, t.id).toBeGreaterThan(2);
      expect(t.tools.length, t.id).toBeGreaterThan(0);
      expect(t.tagline.length, t.id).toBeGreaterThan(5);
    }
  });

  it('las fórmulas y ejemplos con matemática tienen contenido', () => {
    for (const t of TOPICS) {
      for (const b of t.lesson) {
        if (b.type === 'formula') expect(b.math, t.id).toBeTruthy();
        if (b.type === 'list') expect(b.items?.length, t.id).toBeGreaterThan(0);
        if (b.type === 'compare') expect(b.rows?.length, t.id).toBeGreaterThan(0);
      }
    }
  });
});

describe('glosario', () => {
  it('no tiene términos repetidos', () => {
    expect(new Set(GLOSSARY.map((g) => g.term)).size).toBe(GLOSSARY.length);
  });

  it('cada término tiene definición y ejemplo', () => {
    for (const g of GLOSSARY) {
      expect(g.definition.length, g.term).toBeGreaterThan(20);
      expect(g.example.length, g.term).toBeGreaterThan(3);
    }
  });

  it('los términos relacionados existen', () => {
    const names = new Set(GLOSSARY.map((g) => g.term));
    for (const g of GLOSSARY) {
      for (const r of g.related ?? []) {
        expect(names.has(r), `"${r}" (relacionado desde ${g.term}) no existe`).toBe(true);
      }
    }
  });

  it('los temas referenciados existen', () => {
    const ids = new Set(TOPICS.map((t) => t.id));
    for (const g of GLOSSARY) {
      if (g.topicId) expect(ids.has(g.topicId), `${g.term} -> ${g.topicId}`).toBe(true);
    }
  });
});

describe('Profe Álgebra', () => {
  it('responde todas sus propias preguntas canónicas', () => {
    for (const entry of TUTOR_KB) {
      const a = askTutor(entry.question);
      expect(a.entry?.id, `no encontró respuesta para "${entry.question}"`).toBe(entry.id);
    }
  });

  it('responde las preguntas destacadas', () => {
    for (const q of FEATURED_QUESTIONS) {
      expect(askTutor(q).entry, q).toBeDefined();
    }
  });

  it('responde preguntas escritas de otra forma', () => {
    expect(askTutor('como despejo la x?').entry?.id).toBe('que-es-despejar');
    expect(askTutor('por que se cambia de signo cuando paso un numero').entry?.id).toBe('cambio-signo');
    expect(askTutor('que significa 2x').entry?.id).toBe('que-significa-3x');
    expect(askTutor('me da una fraccion, esta mal?').entry?.id).toBe('fraccion-resultado');
  });

  it('admite honestamente cuando no sabe', () => {
    const a = askTutor('cuál es la capital de Mongolia');
    expect(a.entry).toBeUndefined();
    expect(a.fallback).toBeTruthy();
    expect(a.suggestions.length).toBeGreaterThan(0);
  });

  it('los temas referenciados existen', () => {
    const ids = new Set(TOPICS.map((t) => t.id));
    for (const e of TUTOR_KB) {
      if (e.topicId) expect(ids.has(e.topicId), `${e.id} -> ${e.topicId}`).toBe(true);
    }
  });

  it('sus preguntas sugeridas también tienen respuesta', () => {
    for (const e of TUTOR_KB) {
      for (const f of e.followUps ?? []) {
        expect(askTutor(f).entry, `sugerencia sin respuesta: "${f}"`).toBeDefined();
      }
    }
  });
});

describe('ejemplos del traductor', () => {
  it('cada ejemplo se traduce a lo que promete', () => {
    for (const ex of TRANSLATOR_EXAMPLES) {
      const got = textToAlgebra(ex.text);
      expect(got.ok, `"${ex.text}" no se pudo traducir`).toBe(true);
      const norm = (s: string) => {
        const p = tryParseAny(s);
        if (!p.ok) return s.replace(/\s/g, '');
        if (p.relation) return `${polyToString(toPoly(p.relation.left))}=${polyToString(toPoly(p.relation.right))}`;
        return polyToString(toPoly(p.expression!));
      };
      expect(norm(got.result), `"${ex.text}" -> ${got.result}`).toBe(norm(ex.algebra));
    }
  });

  it('el ejemplo del enunciado da 2x + 5', () => {
    expect(polyToString(toPoly(parseExpression(textToAlgebra('El doble de un número más cinco').result)))).toBe('2x + 5');
  });
});
