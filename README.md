# Álgebra Lab

**Entiende las matemáticas, no solo las resuelvas.**

Laboratorio interactivo para aprender álgebra desde cero. No es una calculadora que
escupe resultados: cada paso viene con la operación aplicada a los dos lados, la regla
que lo justifica, una explicación de por qué está permitido y, cuando se puede, una
representación visual.

---

## Índice

1. [Cómo ejecutarlo](#1-cómo-ejecutarlo)
2. [Tecnologías y por qué estas](#2-tecnologías-y-por-qué-estas)
3. [Estructura del proyecto](#3-estructura-del-proyecto)
4. [Cómo funciona el motor matemático](#4-cómo-funciona-el-motor-matemático)
5. [Cómo agregar un tema nuevo](#5-cómo-agregar-un-tema-nuevo)
6. [Cómo agregar ejercicios nuevos](#6-cómo-agregar-ejercicios-nuevos)
7. [Cómo agregar respuestas al Profe Álgebra](#7-cómo-agregar-respuestas-al-profe-álgebra)
8. [Cómo agregar una visualización nueva](#8-cómo-agregar-una-visualización-nueva)
9. [Pruebas](#9-pruebas)
10. [Cómo publicarlo](#10-cómo-publicarlo)
11. [Qué falta / próximos pasos](#11-qué-falta--próximos-pasos)

---

## 1. Cómo ejecutarlo

Necesitás **Node.js 18 o superior**.

```bash
npm install      # instalar dependencias (una sola vez)
npm run dev      # servidor de desarrollo -> http://localhost:5173
```

Otros comandos:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Compila TypeScript y genera `dist/` listo para publicar |
| `npm run preview` | Sirve `dist/` localmente, para revisar el build antes de publicar |
| `npm test` | Corre las pruebas del motor matemático (Vitest) |
| `npm run test:watch` | Las mismas pruebas, en modo watch |
| `npm run typecheck` | Solo verifica tipos, sin compilar |
| `npm run smoke` | Prueba de humo con navegador real: recorre la app e interactúa con cada herramienta |
| `npm run shots` | Genera capturas de pantalla en `.screenshots/` |

`smoke` y `shots` necesitan Playwright (`npm i -D playwright && npx playwright install chromium`).
No hacen falta para desarrollar; son para verificar antes de publicar.

---

## 2. Tecnologías y por qué estas

| Capa | Elección | Por qué |
|---|---|---|
| Framework | **React 18 + TypeScript** | La app tiene 15 secciones, estado de progreso compartido, pasos navegables y deslizadores reactivos. En vanilla, sincronizar todo eso a mano se vuelve inmanejable. TypeScript además hace que el motor matemático sea seguro de refactorizar. |
| Build | **Vite 5** | Arranque instantáneo, build de producción en segundos y salida estática que se publica en cualquier lado. |
| Estilos | **Tailwind CSS 3** | Sin archivos CSS paralelos que se desincronizan. Los componentes reutilizables (`.card`, `.btn-primary`) están definidos en `src/index.css` con `@layer components`. |
| Fórmulas | **KaTeX 0.16** | Render síncrono y mucho más liviano que MathJax. Si una fórmula falla, se muestra el texto plano en vez de romper la pantalla. |
| Motor matemático | **propio** | Ver más abajo. |
| Gráficos | **SVG propio** | Ver más abajo. |
| Pruebas | **Vitest** + **Playwright** | Vitest para el motor (rápido, mismo transformador que Vite). Playwright para verificar que la app real funciona en un navegador real. |

### Por qué NO se usó Math.js, Nerdamer, Algebrite

Todas esas librerías **resuelven**, pero ninguna **explica**. `nerdamer.solve('3x+5=20')`
devuelve `[5]` y ahí termina. Esta app necesita, por cada paso:

- el estado *antes*,
- la operación aplicada explícitamente a los dos lados (`3x + 5 - 5 = 20 - 5`),
- el estado *después*,
- el nombre de la regla matemática,
- una explicación en castellano de por qué está permitida,
- una pista que no revele la respuesta,
- una pregunta de opción múltiple con explicación de cada error posible,
- y opcionalmente datos para dibujar una balanza o una recta.

Eso no se puede sacar de una caja negra: hay que generarlo mientras se resuelve. Por eso
el motor es propio (`src/engine/`, ~2.000 líneas, con 51 pruebas). Como beneficio extra,
no hay dependencias pesadas y el bundle queda chico.

### Por qué NO se usó Recharts ni Plotly

El plano cartesiano de esta app no es un gráfico de datos: es material didáctico.
Necesita triángulo de pendiente, intercepto resaltado, punto arrastrable, líneas guía
punteadas hacia los ejes y etiquetas de coordenadas. Todo eso pelea contra las
abstracciones de una librería de charts, y además habría sumado ~500 KB al bundle.
`CartesianPlane.tsx` son 200 líneas de SVG con control total.

### El asistente es 100% offline

"Profe Álgebra" no llama a ninguna API. Es una base de conocimiento escrita a mano
(`src/content/tutor.ts`) con un buscador por palabras clave. Ventajas: funciona sin
internet, no cuesta nada, se publica como sitio estático sin backend, y las respuestas
se pueden revisar y mejorar como cualquier contenido. Desventaja honesta: solo sabe
responder lo que está escrito ahí.

---

## 3. Estructura del proyecto

```
algebra-lab/
├── index.html                  punto de entrada
├── vite.config.ts              build; BASE_PATH configura la publicación en subcarpeta
├── tailwind.config.js          paleta y animaciones
├── tsconfig.json               TypeScript en modo estricto
├── scripts/
│   ├── smoke.mjs               prueba de humo con navegador real
│   └── screenshots.mjs         capturas de pantalla
└── src/
    ├── main.tsx                monta React
    ├── App.tsx                 layout + ruteo
    ├── routes.ts               rutas por hash (#/tema/ecuaciones)
    ├── index.css               Tailwind + clases reutilizables
    │
    ├── engine/                 ← MOTOR MATEMÁTICO (sin React, puro TypeScript)
    │   ├── frac.ts             aritmética exacta con fracciones
    │   ├── ast.ts              árbol de sintaxis de una expresión
    │   ├── tokenizer.ts        texto → piezas
    │   ├── parser.ts           piezas → árbol
    │   ├── printer.ts          árbol → texto y LaTeX (conserva los paréntesis)
    │   ├── poly.ts             forma canónica (polinomios) y comparación
    │   ├── expand.ts           distributiva, guardando el paso intermedio
    │   ├── simplify.ts         reducción de términos semejantes, con agrupación
    │   ├── solve.ts            ecuaciones e inecuaciones paso a paso
    │   ├── systems.ts          sistemas 2×2 por reducción
    │   ├── factor.ts           factorización con modelo de área
    │   ├── errors.ts           detector de errores comunes
    │   ├── translator.ts       castellano ↔ álgebra
    │   ├── generator.ts        generador de ejercicios
    │   ├── words.ts            números en palabras
    │   ├── types.ts            Step, Solution, StepVisual…
    │   └── *.test.ts           51 pruebas
    │
    ├── content/                ← CONTENIDO (datos, no código)
    │   ├── topics.ts           los 15 temas con su teoría
    │   ├── glossary.ts         glosario
    │   └── tutor.ts            base de conocimiento del Profe
    │
    ├── state/
    │   ├── ProgressContext.tsx progreso, racha, dominio por área
    │   └── storage.ts          localStorage con manejo de errores
    │
    ├── components/
    │   ├── layout/Sidebar.tsx
    │   ├── math/
    │   │   ├── Katex.tsx        render de fórmulas
    │   │   ├── MathInput.tsx    entrada con validación en vivo y teclado de símbolos
    │   │   └── StepPlayer.tsx   ← paso a paso + Explícame + Inténtalo tú
    │   ├── viz/
    │   │   ├── BalanceScale.tsx la balanza
    │   │   ├── NumberLine.tsx   recta numérica
    │   │   ├── CartesianPlane.tsx plano interactivo
    │   │   └── StepVisual.tsx   despachador + agrupación + modelo de área
    │   └── ui/index.tsx         Card, Slider, ProgressBar, Callout…
    │
    └── modules/                ← PANTALLAS Y HERRAMIENTAS
        ├── HomeView.tsx
        ├── TopicView.tsx        teoría + herramientas del tema
        ├── SolverPanel.tsx
        ├── SimplifierPanel.tsx
        ├── TranslatorPanel.tsx
        ├── SystemPanel.tsx
        ├── FactorPanel.tsx
        ├── ExplorerPanel.tsx
        ├── PlanePanel.tsx
        ├── NumberLinePanel.tsx
        ├── ErrorDetectorPanel.tsx
        ├── PracticePanel.tsx
        ├── TutorView.tsx
        ├── GlossaryView.tsx
        └── ProgressView.tsx
```

**La regla de oro de esta arquitectura:** `engine/` no importa nada de React, y
`components/` no sabe nada de álgebra. El puente entre los dos es el tipo `Step`
(en `engine/types.ts`), que lleva toda la carga pedagógica lista para renderizar.
Gracias a eso, el motor se puede probar sin navegador y la interfaz se puede rediseñar
sin tocar matemática.

---

## 4. Cómo funciona el motor matemático

El recorrido de `3x + 5 = 20`:

```
"3x + 5 = 20"
      │
      ├─ tokenizer.ts ──▶  [num 3][ident x][op +][num 5][rel =][num 20]
      │
      ├─ parser.ts ─────▶  Relation { left: add(mul(3,x), 5), right: 20, op: '=' }
      │                    ↑ el árbol conserva los paréntesis originales,
      │                      porque "acá hay un paréntesis" es un paso pedagógico
      │
      ├─ poly.ts ───────▶  forma canónica: { x: 3, const: 5 } = { const: 20 }
      │                    ↑ dos expresiones son equivalentes si y solo si
      │                      su polinomio es idéntico
      │
      └─ solve.ts ──────▶  Step[] con título, operación, regla, explicación,
                           porqué, pista, pregunta y visual
```

**Fracciones exactas.** `frac.ts` implementa aritmética racional porque
`0.1 + 0.2 = 0.30000000000000004` es inaceptable en una app que enseña. Si el resultado
es `1/3`, se muestra `1/3`, no `0.3333333333333333`.

**El paso intermedio.** `expand.ts` devuelve `2·x + 2·3` antes de calcular `2x + 6`,
para que se vea de dónde salió el 6. Lo mismo hace `solve.ts` con
`3x + 5 - 5 = 20 - 5` antes de `3x = 15`. Ese renglón es el corazón didáctico de la app.

**El detector de errores** (`errors.ts`) funciona en dos etapas: primero comprueba si el
paso del estudiante es *equivalente* al anterior (si lo es, está bien aunque el camino no
sea el que la app hubiera elegido); si no lo es, prueba un catálogo de transformaciones
equivocadas típicas y, cuando alguna reproduce exactamente lo que escribió, sabe qué
error cometió y puede explicárselo con precisión.

---

## 5. Cómo agregar un tema nuevo

Todo el contenido vive en `src/content/topics.ts` como datos. **No hay que tocar ningún
componente.** Agregá un objeto al arreglo `TOPICS`:

```ts
{
  id: 'radicales',                    // único, se usa en la URL: #/tema/radicales
  number: 16,
  title: 'Radicales',
  icon: '√',
  tagline: 'Raíces y sus propiedades',

  // Qué herramientas interactivas aparecen debajo de la teoría.
  // Opciones: solver | simplifier | translator | numberline | plane |
  //           system | factorizer | explorer | errors | practice
  tools: ['simplifier', 'practice'],

  // Ejemplos precargados en la herramienta principal
  examples: ['√(x^2)', '√4 + √9'],

  lesson: [
    { type: 'idea',    title: 'La idea clave', body: '…' },
    { type: 'text',    title: 'Un subtítulo',  body: '…' },
    { type: 'formula', title: 'La regla',      math: '√(a·b) = √a · √b' },
    { type: 'warning', title: 'Error común',   body: '…' },
    { type: 'list',    title: 'Pasos',         items: ['1. …', '2. …'] },
    { type: 'example', title: 'Ejemplo',       body: '…', math: '√16 = 4' },
    { type: 'compare', title: 'Comparación',
      rows: [{ good: '√4 = 2', bad: '√4 = ±2', note: 'la raíz principal es positiva' }] },
  ],
}
```

El tema aparece automáticamente en el menú lateral, en el mapa de la pantalla de inicio y
en el dashboard de progreso.

Para que el tema entre además en alguna **área** del dashboard, agregá su `id` al arreglo
`AREAS` de `src/state/ProgressContext.tsx`.

---

## 6. Cómo agregar ejercicios nuevos

### Opción A — un generador para un tema nuevo

En `src/engine/generator.ts`, escribí una función y registrala:

```ts
function genRadicales(rng: Rng, d: Difficulty): Exercise {
  // Truco clave: elegí PRIMERO la respuesta y después construí el enunciado.
  // Así nunca sale un ejercicio "fácil" cuya respuesta es 17/23.
  const r = rng.int(2, 9);
  return {
    id: `rad-${rng.seed}`,
    topicId: 'radicales',
    difficulty: d,
    kind: 'simplify',
    prompt: 'Simplificá la raíz:',
    input: `√${r * r}`,
    answer: String(r),
    answerValue: r,
  };
}

const GENERATORS: Record<string, (rng: Rng, d: Difficulty) => Exercise> = {
  // …los que ya están
  radicales: genRadicales,   // ← agregar acá
};
```

El generador aparece solo en el selector de temas de la sección Ejercicios.

### Opción B — problemas con enunciado

Agregá una plantilla al arreglo `WORD_TEMPLATES` del mismo archivo:

```ts
(rng: Rng) => {
  const litros = rng.int(20, 80);
  const precio = rng.int(800, 1500);
  return {
    story: `Cargaste ${litros} litros de nafta y pagaste $${litros * precio}. ¿Cuánto sale el litro?`,
    input: `${litros}x = ${litros * precio}`,
    answer: `x = ${precio}`,
    value: precio,
  };
},
```

### Opción C — ejemplos fijos en un tema

Es lo más simple: agregalos al arreglo `examples` del tema en `topics.ts`. Aparecen como
botones debajo del campo de entrada.

---

## 7. Cómo agregar respuestas al Profe Álgebra

En `src/content/tutor.ts`, sumá una entrada a `TUTOR_KB`:

```ts
{
  id: 'que-es-una-raiz',
  question: '¿Qué es una raíz cuadrada?',          // se muestra como sugerencia
  keys: ['raiz', 'cuadrada', 'radical'],           // suman 1 punto cada una
  strong: ['raiz'],                                // suman 3 puntos cada una
  topicId: 'radicales',                            // opcional: botón "ir al tema"
  answer:
    'Una raíz cuadrada es… \n\n' +                 // \n\n separa párrafos
    'Podés usar **negrita** y `código`.',
  followUps: ['¿Qué es una potencia?'],            // botones de pregunta siguiente
}
```

El buscador normaliza la pregunta (minúsculas, sin tildes) y elige la entrada con mejor
puntaje relativo. Si ninguna llega al umbral, responde honestamente que no la sabe y
ofrece las preguntas destacadas.

**Importante:** las palabras clave van **sin tildes** (el texto se normaliza antes de
comparar).

---

## 8. Cómo agregar una visualización nueva

1. Agregá el tipo al union `StepVisual` en `src/engine/types.ts`:

```ts
| { type: 'fracciones'; total: number; pintadas: number; caption: string }
```

2. Creá el componente en `src/components/viz/`.

3. Agregá el `case` en `StepVisualView` (`src/components/viz/StepVisual.tsx`).

4. Desde cualquier paso del motor, adjuntala:

```ts
steps.push({ …, visual: { type: 'fracciones', total: 8, pintadas: 3, caption: '…' } });
```

Los módulos de la app no necesitan cambios: renderizan `<StepVisualView>` y listo.

---

## 9. Pruebas

```bash
npm test          # 51 pruebas del motor matemático
npm run smoke     # 21 comprobaciones en un navegador real
```

Las de `npm test` cubren fracciones, parser, simplificación, ecuaciones, inecuaciones,
sistemas, factorización, detector de errores, traductor y generador.

Las de `npm run smoke` levantan el build, abren Chromium y verifican que las
herramientas funcionan de verdad: que el resolutor resuelve, que aparece el renglón
intermedio, que el modo Explícame muestra el porqué, que la balanza se dibuja, que el
detector encuentra el error de signo, que el generador corrige, etc. Además falla si
aparece **cualquier** error de JavaScript en consola.

Si tocás el motor, corré `npm test` antes de commitear. Si tocás la interfaz, `npm run smoke`.

---

## 10. Cómo publicarlo

El resultado del build es HTML, CSS y JS estáticos: no necesita servidor ni base de
datos. El ruteo es **por hash** (`#/tema/ecuaciones`) justamente para que funcione en
cualquier hosting sin configurar reescrituras y para que F5 nunca dé 404.

### GitHub Pages

```bash
# 1. Publicar en https://TU-USUARIO.github.io/algebra-lab/
BASE_PATH=/algebra-lab/ npm run build
npx gh-pages -d dist

# 2. En GitHub: Settings → Pages → Source: rama gh-pages
```

Si el repositorio se llama `TU-USUARIO.github.io` (sitio raíz), usá `npm run build` sin
`BASE_PATH`.

También podés automatizarlo con el workflow que viene en `.github/workflows/deploy.yml`:
cada push a `main` publica solo. Para activarlo, en GitHub andá a
**Settings → Pages → Source: GitHub Actions**.

### Vercel

```bash
npm i -g vercel
vercel
```

Detecta Vite automáticamente. Framework: Vite · Build: `npm run build` · Output: `dist`.

### Netlify

```bash
npm i -g netlify-cli
netlify deploy --prod --dir=dist
```

O arrastrá la carpeta `dist/` a [app.netlify.com/drop](https://app.netlify.com/drop).

### Cualquier hosting estático

Subí el contenido de `dist/` y listo. Funciona hasta abriendo `dist/index.html`
localmente si servís la carpeta con cualquier servidor estático.

---

## 11. Qué falta / próximos pasos

Lo que hoy **no** hace, dicho sin vueltas:

- **Ecuaciones de segundo grado paso a paso.** El motor factoriza trinomios, pero no
  resuelve `x² - 5x + 6 = 0` con pasos. Falta escribir `solveQuadratic()` en `solve.ts`
  (factorización, fórmula general y completar cuadrados).
- **Sistemas de 3×3 o más.** Hoy solo 2×2.
- **Fracciones algebraicas.** `(x+1)/(x-2)` se parsea pero no se simplifica; el motor
  solo divide por constantes y monomios.
- **Valor absoluto, radicales, logaritmos.** No están.
- **Funciones no lineales.** El plano grafica rectas; falta parábolas.
- **Exportar a PDF** la resolución de un ejercicio.
- **Modo claro.** Hoy es solo oscuro (las variables de color ya están centralizadas en
  `tailwind.config.js`, así que agregarlo es mayormente trabajo de paleta).

---

## Licencia

Uso libre para fines educativos.

Hecho con la idea de que entender por qué funciona algo vale más que saber aplicarlo.
