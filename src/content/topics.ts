/**
 * Los 15 temas del menú, con su contenido teórico.
 *
 * Todo el contenido vive acá como datos, no como JSX. Eso significa que para agregar
 * un tema nuevo no hace falta tocar ningún componente: se agrega un objeto a este
 * arreglo y la app lo muestra sola. (Ver README, sección "Cómo agregar nuevos temas".)
 */

export type BlockType =
  | 'text'      // párrafo normal
  | 'idea'      // la idea clave del tema, destacada
  | 'example'   // ejemplo trabajado
  | 'warning'   // error común
  | 'formula'   // fórmula o identidad
  | 'compare'   // tabla de dos columnas: bien / mal
  | 'list';     // lista de puntos

export interface LessonBlock {
  type: BlockType;
  title?: string;
  body?: string;
  /** para 'example' y 'formula': expresión en texto plano */
  math?: string;
  /** para 'compare' */
  rows?: { good: string; bad: string; note: string }[];
  items?: string[];
}

/** Herramientas interactivas que se muestran debajo de la teoría. */
export type ToolId =
  | 'solver'        // resolución paso a paso
  | 'simplifier'    // reducción de términos
  | 'translator'    // lenguaje algebraico
  | 'numberline'    // recta numérica
  | 'plane'         // plano cartesiano
  | 'system'        // sistema de ecuaciones
  | 'factorizer'    // factorización
  | 'explorer'      // sliders
  | 'errors'        // detector de errores
  | 'practice';     // ejercicios generados

export interface Topic {
  id: string;
  number: number;
  title: string;
  icon: string;
  tagline: string;
  lesson: LessonBlock[];
  tools: ToolId[];
  /** ejemplos precargados en la herramienta principal */
  examples: string[];
}

export const TOPICS: Topic[] = [
  {
    id: 'conceptos-basicos',
    number: 1,
    title: 'Conceptos básicos',
    icon: '◆',
    tagline: 'Qué es el álgebra y para qué sirve',
    tools: ['simplifier', 'practice'],
    examples: ['3 + 4', '2 · 5 + 1'],
    lesson: [
      {
        type: 'idea',
        title: 'El álgebra es aritmética con casilleros vacíos',
        body:
          'En aritmética escribís 3 + 4 = 7. En álgebra escribís 3 + □ = 7 y preguntás qué va en el casillero. ' +
          'La única novedad es que al casillero le ponemos una letra en vez de un cuadrado. Eso es todo lo que cambió.',
      },
      {
        type: 'text',
        title: '¿Por qué molestarse en usar letras?',
        body:
          'Porque una letra te deja escribir una regla que vale para infinitos casos a la vez. ' +
          '"El perímetro de un cuadrado es 4 veces el lado" se escribe P = 4L, y esa sola línea sirve para un cuadrado de 3 cm, ' +
          'de 17 cm o de 2,5 km. Sin letras tendrías que escribir un caso por cada medida posible.',
      },
      {
        type: 'text',
        title: 'Las reglas siguen siendo las mismas',
        body:
          'No hay una "aritmética del álgebra" aparte. El orden de las operaciones, la propiedad conmutativa, ' +
          'los signos de los negativos: todo lo que ya sabías sigue valiendo igual. La letra se comporta como un número, ' +
          'porque ES un número: uno que todavía no sabemos cuál es.',
      },
      {
        type: 'list',
        title: 'El orden de las operaciones (no cambia nunca)',
        items: [
          '1. Lo que está dentro de paréntesis',
          '2. Potencias y raíces',
          '3. Multiplicaciones y divisiones, de izquierda a derecha',
          '4. Sumas y restas, de izquierda a derecha',
        ],
      },
      {
        type: 'warning',
        title: 'El error más caro de todos',
        body:
          'Leer 3x como "3 más x". No: 3x significa "3 por x". Cuando dos cosas están pegadas sin signo, se están multiplicando. ' +
          'Este malentendido arruina después todos los despejes, porque para sacar una multiplicación hay que dividir, no restar.',
      },
    ],
  },

  {
    id: 'lenguaje-algebraico',
    number: 2,
    title: 'Lenguaje algebraico',
    icon: '⇄',
    tagline: 'Traducir del castellano a los símbolos',
    tools: ['translator', 'practice'],
    // Los ejemplos precargados son siempre expresiones algebraicas válidas: el traductor
    // tiene su propio banco de frases en castellano (TRANSLATOR_EXAMPLES).
    examples: ['2x + 5', 'x/2 - 3', '3x = 18'],
    lesson: [
      {
        type: 'idea',
        title: 'El álgebra es un idioma, y todo idioma se traduce',
        body:
          'La mitad de los problemas de álgebra no son problemas de cálculo: son problemas de traducción. ' +
          'Si podés pasar la frase a símbolos, el resto es maquinaria que la app te va a mostrar paso a paso.',
      },
      {
        type: 'compare',
        title: 'Diccionario básico',
        rows: [
          { good: 'x + 5', bad: '5 + x', note: '"un número aumentado en 5" — las dos formas son correctas, la suma es conmutativa' },
          { good: 'x - 5', bad: '5 - x', note: '"un número disminuido en 5" — acá el orden SÍ importa: la resta no es conmutativa' },
          { good: '2x', bad: 'x + 2', note: '"el doble de un número" es multiplicar por 2, no sumar 2' },
          { good: 'x/2', bad: '2/x', note: '"la mitad de un número" es x dividido 2' },
          { good: '2(x + 3)', bad: '2x + 3', note: '"el doble de (un número más 3)" — el paréntesis dice qué se duplica' },
          { good: 'x²', bad: '2x', note: '"el cuadrado de un número" es x·x, no x+x' },
        ],
      },
      {
        type: 'text',
        title: 'La palabra clave es la que manda',
        body:
          '"Aumentado en", "más", "sumado a" → suma. "Disminuido en", "menos", "quitado" → resta. ' +
          '"Doble", "triple", "veces", "producto" → multiplicación. "Mitad", "tercera parte", "cociente" → división. ' +
          '"Es", "da", "resulta", "equivale a" → signo igual.',
      },
      {
        type: 'warning',
        title: 'Ojo con "menos"',
        body:
          '"Cinco menos un número" es 5 - x. "Un número menos cinco" es x - 5. ' +
          'No son lo mismo: si x = 2, la primera da 3 y la segunda da -3. En la resta el orden cambia el resultado.',
      },
    ],
  },

  {
    id: 'variables-constantes',
    number: 3,
    title: 'Variables y constantes',
    icon: 'x',
    tagline: 'Qué es fijo y qué puede cambiar',
    tools: ['explorer', 'practice'],
    examples: ['3x + 5'],
    lesson: [
      {
        type: 'idea',
        title: 'Constante: no cambia. Variable: puede cambiar.',
        body:
          'En 3x + 5, el 3 y el 5 son constantes: siempre valen lo mismo. La x es una variable: representa un número que puede tomar distintos valores. ' +
          'Cambiar el valor de x cambia el resultado de toda la expresión.',
      },
      {
        type: 'text',
        title: 'La misma letra, dos papeles distintos',
        body:
          'En una ECUACIÓN (3x + 5 = 20) la x es una incógnita: hay un valor concreto que la hace verdadera y lo tenemos que encontrar. ' +
          'En una FUNCIÓN (y = 3x + 5) la x es una variable de verdad: la podés mover libremente y ver qué le pasa a y. ' +
          'Es la misma letra, pero el papel que juega es distinto, y confundirlos genera mucha frustración innecesaria.',
      },
      {
        type: 'example',
        title: 'Probá vos con los deslizadores',
        body: 'Abajo podés mover el coeficiente y la constante y ver cómo cambia la expresión y su gráfico en tiempo real.',
        math: '3x + 5',
      },
      {
        type: 'text',
        title: '¿Por qué se usa la x?',
        body:
          'Por costumbre histórica, nada más. Podés usar cualquier letra: en física se usa t para el tiempo, v para velocidad, ' +
          'en geometría L para el lado. La letra no tiene poderes: lo que importa es qué representa.',
      },
    ],
  },

  {
    id: 'terminos',
    number: 4,
    title: 'Términos algebraicos',
    icon: '▮',
    tagline: 'Las piezas que forman una expresión',
    tools: ['simplifier', 'practice'],
    examples: ['-5x²y + 3x - 7'],
    lesson: [
      {
        type: 'idea',
        title: 'Un término es un bloque que se suma o se resta',
        body:
          'En -5x² + 3x - 7 hay tres términos: -5x², +3x y -7. Los términos se separan siempre en los signos + y -. ' +
          'Adentro de un término puede haber multiplicaciones y potencias, pero nunca una suma "suelta".',
      },
      {
        type: 'list',
        title: 'Las partes de un término',
        items: [
          'Signo: el + o el - que lo precede. Si no hay nada, es +.',
          'Coeficiente: el número que multiplica. En 5x el coeficiente es 5. En x el coeficiente es 1 (aunque no se escriba).',
          'Parte literal: las letras con sus exponentes. En -5x²y la parte literal es x²y.',
          'Grado: la suma de los exponentes de la parte literal. -5x²y es de grado 3 (2 + 1).',
        ],
      },
      {
        type: 'text',
        title: 'Términos semejantes',
        body:
          'Dos términos son semejantes cuando tienen EXACTAMENTE la misma parte literal. ' +
          '3x y -8x son semejantes. 3x y 3x² no lo son, porque x y x² son cantidades distintas. ' +
          '2xy y 5yx sí son semejantes: el orden de las letras no importa, xy y yx son lo mismo.',
      },
      {
        type: 'warning',
        title: 'El coeficiente invisible',
        body:
          'x es lo mismo que 1x, y -x es lo mismo que -1x. Olvidarse de ese 1 es la causa número uno de errores al reducir: ' +
          'x + 3x no da 3x, da 4x.',
      },
    ],
  },

  {
    id: 'expresiones',
    number: 5,
    title: 'Expresiones algebraicas',
    icon: '∑',
    tagline: 'Cómo se arman y cómo se evalúan',
    tools: ['simplifier', 'explorer', 'practice'],
    examples: ['2x + 3y - 5', 'x² - 4x + 4'],
    lesson: [
      {
        type: 'idea',
        title: 'Una expresión no es una pregunta, es una receta',
        body:
          'x² - 4x + 4 no pregunta nada y no se "resuelve". Es una instrucción: "dame un número, lo elevo al cuadrado, ' +
          'le resto cuatro veces ese número y le sumo cuatro". Lo que sí se puede hacer es SIMPLIFICARLA (escribirla más corta) ' +
          'o EVALUARLA (darle un valor a la letra y calcular).',
      },
      {
        type: 'compare',
        title: 'Expresión vs. ecuación',
        rows: [
          { good: '2x + 5', bad: '', note: 'Expresión: se simplifica o se evalúa. No tiene "solución".' },
          { good: '2x + 5 = 15', bad: '', note: 'Ecuación: tiene signo =. Se resuelve, y la respuesta es un número.' },
          { good: 'y = 2x + 5', bad: '', note: 'Función: relaciona dos variables. Se grafica.' },
        ],
      },
      {
        type: 'text',
        title: 'Evaluar una expresión',
        body:
          'Reemplazás cada letra por su valor y hacés las cuentas respetando el orden de operaciones. ' +
          'Truco importante: poné el valor entre paréntesis. Si x = -3, entonces x² es (-3)² = 9, no -3² = -9. ' +
          'Ese paréntesis te ahorra muchísimos errores de signo.',
      },
      { type: 'formula', title: 'Clasificación por cantidad de términos', math: 'monomio (1) · binomio (2) · trinomio (3) · polinomio (varios)' },
    ],
  },

  {
    id: 'reduccion',
    number: 6,
    title: 'Reducción de términos semejantes',
    icon: '⊕',
    tagline: 'Juntar lo que se puede juntar',
    tools: ['simplifier', 'practice', 'errors'],
    examples: ['3x + 5x - 2 + 7', '4a - 2b + 3a + 5b', '2x² + 3x - x² + x'],
    lesson: [
      {
        type: 'idea',
        title: 'Solo se suman cosas de la misma especie',
        body:
          '3 sillas + 5 sillas = 8 sillas. 3 sillas + 5 mesas = 3 sillas + 5 mesas, no se puede acortar. ' +
          'Con las letras pasa exactamente lo mismo: 3x + 5x = 8x, pero 3x + 5 se queda como está.',
      },
      {
        type: 'example',
        title: 'Paso a paso',
        body: 'Se agrupan los semejantes, se suman los coeficientes y la parte literal se copia tal cual (no se toca).',
        math: '3x + 5x - 2 + 7 = (3 + 5)x + (-2 + 7) = 8x + 5',
      },
      {
        type: 'warning',
        title: 'La parte literal NO se suma',
        body: '3x + 5x = 8x, no 8x². Estás contando cuántas x hay, no multiplicándolas entre sí.',
      },
      {
        type: 'warning',
        title: 'Cuidado con los signos',
        body:
          'El signo pertenece al término que está a su derecha. En 5x - 8x, el segundo término es -8x, así que ' +
          '5x - 8x = (5 - 8)x = -3x. Si te llevás el signo puesto, no te equivocás.',
      },
    ],
  },

  {
    id: 'distributiva',
    number: 7,
    title: 'Propiedad distributiva',
    icon: '⤳',
    tagline: 'Cómo romper un paréntesis sin romper la expresión',
    tools: ['simplifier', 'practice', 'errors'],
    examples: ['2(x + 3)', '-3(2x - 5)', '4(x + 2) - 3(x - 1)'],
    lesson: [
      {
        type: 'formula',
        title: 'La regla',
        math: 'a(b + c) = a·b + a·c',
      },
      {
        type: 'idea',
        title: 'Por qué funciona',
        body:
          'Pensalo con áreas. Un rectángulo de altura a y base (b + c) se puede partir en dos: uno de a×b y otro de a×c. ' +
          'El área total es la misma, la mires como la mires. Eso es exactamente lo que dice la distributiva.',
      },
      {
        type: 'text',
        title: 'Qué hace un paréntesis',
        body:
          'Un paréntesis dice "esto es un solo bloque". Mientras esté ahí, no podés mover los términos de adentro por separado. ' +
          'La distributiva es la forma legal de romper ese bloque sin cambiar el valor de la expresión.',
      },
      {
        type: 'warning',
        title: 'Error #1: multiplicar solo el primero',
        body: '2(x + 3) NO es 2x + 3. Es 2x + 6. El 2 multiplica a TODO lo de adentro, sin excepción.',
      },
      {
        type: 'warning',
        title: 'Error #2: perder el signo',
        body:
          'Cuando lo de afuera es negativo, TODOS los signos de adentro se dan vuelta. ' +
          '-(x - 3) = -x + 3, no -x - 3. Un menos delante de un paréntesis es un -1 multiplicando.',
      },
      {
        type: 'example',
        title: 'Con dos paréntesis',
        math: '4(x + 2) - 3(x - 1) = 4x + 8 - 3x + 3 = x + 11',
      },
    ],
  },

  {
    id: 'ecuaciones',
    number: 8,
    title: 'Ecuaciones de primer grado',
    icon: '⚖',
    tagline: 'La balanza: lo que hago de un lado, lo hago del otro',
    tools: ['solver', 'errors', 'practice', 'numberline'],
    examples: ['3x + 5 = 20', 'x + 5 = 12', '3x = 18', '2x + 5 = 17', '3x - 4 = 2x + 8', '2(x + 3) = 14'],
    lesson: [
      {
        type: 'idea',
        title: 'El signo = es una balanza equilibrada',
        body:
          'No significa "acá va el resultado". Significa que los dos lados pesan exactamente lo mismo. ' +
          'Toda la técnica de resolución sale de una sola idea: si le hago lo mismo a los dos platillos, la balanza sigue equilibrada.',
      },
      {
        type: 'text',
        title: 'El objetivo: dejar sola a la x',
        body:
          'Resolver es transformar la ecuación, paso a paso, hasta que quede "x = algo". ' +
          'Cada transformación tiene que ser legal, es decir, tiene que dejar la ecuación con la misma solución. ' +
          'A eso se le llama ecuaciones equivalentes.',
      },
      {
        type: 'list',
        title: 'Las cuatro operaciones permitidas',
        items: [
          'Sumar el mismo número a ambos lados',
          'Restar el mismo número a ambos lados',
          'Multiplicar ambos lados por el mismo número (≠ 0)',
          'Dividir ambos lados por el mismo número (≠ 0)',
        ],
      },
      {
        type: 'text',
        title: 'La estrategia, siempre igual',
        body:
          '1) Sacar paréntesis. 2) Reducir términos semejantes en cada lado. 3) Juntar las x de un lado y los números del otro. ' +
          '4) Dividir por el coeficiente de la x. 5) Comprobar reemplazando en la ecuación ORIGINAL.',
      },
      {
        type: 'warning',
        title: '"Pasar al otro lado" no existe',
        body:
          'Es un atajo verbal para no escribir el paso intermedio. Lo que realmente pasa cuando "pasás el +5 restando" ' +
          'es que restaste 5 en los DOS lados y del lado izquierdo se canceló. Si escribís ese renglón intermedio, ' +
          'los errores de signo desaparecen casi por completo.',
      },
    ],
  },

  {
    id: 'inecuaciones',
    number: 9,
    title: 'Inecuaciones',
    icon: '<',
    tagline: 'Cuando la respuesta no es un número sino un tramo',
    tools: ['solver', 'numberline', 'practice'],
    examples: ['2x + 1 > 7', '3x - 2 <= 10', '-2x > 6', '5 - x < 2'],
    lesson: [
      {
        type: 'idea',
        title: 'La respuesta es un conjunto, no un punto',
        body:
          'x = 3 es un solo número. x > 3 son infinitos números: 3,001, 4, 17, un millón. ' +
          'Por eso el resultado de una inecuación se dibuja en la recta numérica: es un tramo entero.',
      },
      {
        type: 'text',
        title: 'Casi todo funciona igual que en una ecuación',
        body:
          'Sumar o restar el mismo número en ambos lados: permitido, y no pasa nada raro. ' +
          'Multiplicar o dividir por un número POSITIVO: permitido, tampoco pasa nada.',
      },
      {
        type: 'warning',
        title: 'La única regla nueva (y la más importante)',
        body:
          'Al multiplicar o dividir por un número NEGATIVO, el signo de la desigualdad se da vuelta. ' +
          'Mirá por qué: 2 < 5 es verdadero. Multiplicá los dos lados por -1: -2 y -5. Y resulta que -2 > -5. ' +
          'El orden se invirtió porque los negativos "van al revés" en la recta.',
      },
      {
        type: 'compare',
        title: 'Los cuatro signos',
        rows: [
          { good: 'x > 3', bad: '', note: 'mayor que 3, sin incluir el 3. Punto abierto ○' },
          { good: 'x ≥ 3', bad: '', note: 'mayor o igual, incluye el 3. Punto lleno ●' },
          { good: 'x < 3', bad: '', note: 'menor que 3, sin incluir el 3' },
          { good: 'x ≤ 3', bad: '', note: 'menor o igual, incluye el 3' },
        ],
      },
    ],
  },

  {
    id: 'sistemas',
    number: 10,
    title: 'Sistemas de ecuaciones',
    icon: '⋔',
    tagline: 'Dos condiciones al mismo tiempo = dos rectas que se cruzan',
    tools: ['system', 'plane', 'practice'],
    examples: ['x + y = 10', 'x - y = 2'],
    lesson: [
      {
        type: 'idea',
        title: 'La solución es el punto donde las rectas se cruzan',
        body:
          'Una ecuación con dos incógnitas tiene infinitas soluciones: todos los puntos de una recta. ' +
          'Si pedís que se cumplan DOS ecuaciones a la vez, te quedás solo con los puntos que están en las dos rectas: ' +
          'normalmente uno solo, el de la intersección.',
      },
      {
        type: 'list',
        title: 'Tres escenarios posibles',
        items: [
          'Las rectas se cruzan en un punto → una solución única',
          'Las rectas son paralelas → no hay solución (sistema incompatible)',
          'Las rectas son la misma → infinitas soluciones (sistema compatible indeterminado)',
        ],
      },
      {
        type: 'text',
        title: 'Método de reducción (eliminación)',
        body:
          'Se multiplica cada ecuación por un número elegido a propósito para que una de las incógnitas quede con ' +
          'coeficientes opuestos. Al sumar las dos ecuaciones, esa incógnita se cancela y queda una ecuación de primer grado, ' +
          'que ya sabemos resolver.',
      },
      {
        type: 'text',
        title: 'Método de sustitución',
        body:
          'Se despeja una incógnita en una ecuación y se reemplaza esa expresión en la otra. ' +
          'Conviene cuando alguna incógnita ya está sola o tiene coeficiente 1.',
      },
      {
        type: 'warning',
        title: 'No te olvides de la segunda incógnita',
        body:
          'Encontrar x es la mitad del trabajo. La solución de un sistema 2×2 es un PAR de números (x, y). ' +
          'Y hay que comprobarla en las dos ecuaciones, no en una sola.',
      },
    ],
  },

  {
    id: 'productos-notables',
    number: 11,
    title: 'Productos notables',
    icon: '□',
    tagline: 'Multiplicaciones que aparecen tanto que conviene reconocerlas',
    tools: ['simplifier', 'practice'],
    examples: ['(x + 3)^2', '(x - 4)^2', '(x + 5)(x - 5)'],
    lesson: [
      {
        type: 'idea',
        title: 'No son reglas nuevas: son atajos',
        body:
          'Todos los productos notables salen de aplicar la distributiva. Podés hacerlos "a mano" siempre. ' +
          'Se memorizan solo porque aparecen tantas veces que reconocerlos ahorra tiempo y errores.',
      },
      { type: 'formula', title: 'Cuadrado de un binomio (suma)', math: '(a + b)² = a² + 2ab + b²' },
      { type: 'formula', title: 'Cuadrado de un binomio (resta)', math: '(a - b)² = a² - 2ab + b²' },
      { type: 'formula', title: 'Suma por diferencia', math: '(a + b)(a - b) = a² - b²' },
      {
        type: 'text',
        title: 'De dónde sale el "2ab"',
        body:
          '(a + b)² es (a + b)(a + b). Al distribuir salen cuatro productos: a·a, a·b, b·a y b·b. ' +
          'Los dos del medio son iguales (a·b y b·a), y por eso se juntan en 2ab. No es magia ni hay que creerlo: se ve al desarrollar.',
      },
      {
        type: 'warning',
        title: 'El error clásico del cuadrado',
        body:
          '(a + b)² NO es a² + b². Falta el término del medio. Comprobalo con números: (2 + 3)² = 25, ' +
          'pero 2² + 3² = 13. No dan lo mismo, y la diferencia es justo 2·2·3 = 12.',
      },
      {
        type: 'text',
        title: 'Por qué en la suma por diferencia se cancela el medio',
        body:
          '(a + b)(a - b) da a² - ab + ab - b². Los dos términos del medio son opuestos, se cancelan, y queda a² - b². ' +
          'Ojo: a² + b² (suma de cuadrados) no se factoriza con números reales, justamente porque ahí no hay nada que se cancele.',
      },
    ],
  },

  {
    id: 'factorizacion',
    number: 12,
    title: 'Factorización',
    icon: '⊗',
    tagline: 'El camino inverso de la distributiva',
    tools: ['factorizer', 'practice'],
    examples: ['x^2 + 5x + 6', '4x^2 - 9', '6x + 9', 'x^2 - x - 6'],
    lesson: [
      {
        type: 'idea',
        title: 'Factorizar es escribir una suma como un producto',
        body:
          'La distributiva convierte un producto en suma: 2(x+3) → 2x+6. Factorizar hace el camino de vuelta: ' +
          '2x+6 → 2(x+3). Es la misma expresión vestida de otra forma.',
      },
      {
        type: 'text',
        title: '¿Para qué sirve?',
        body:
          'Para resolver ecuaciones. Si tenés (x+2)(x+3) = 0, sabés que x+2 = 0 o x+3 = 0, porque la única manera ' +
          'de que un producto dé cero es que alguno de los factores sea cero. Ese razonamiento no existe mientras esté escrito como suma.',
      },
      {
        type: 'list',
        title: 'El orden en que se intenta',
        items: [
          '1. Factor común: ¿hay algo que se repita en todos los términos? 6x + 9 = 3(2x + 3)',
          '2. Diferencia de cuadrados: a² - b² = (a+b)(a-b). Ej: 4x² - 9 = (2x+3)(2x-3)',
          '3. Trinomio cuadrado perfecto: a² ± 2ab + b² = (a ± b)²',
          '4. Trinomio x² + bx + c: dos números que multiplicados den c y sumados den b',
        ],
      },
      {
        type: 'example',
        title: 'De dónde salen el 2 y el 3 en x² + 5x + 6',
        body:
          'Desarrollá (x + p)(x + q): te da x² + (p+q)x + pq. Comparando con x² + 5x + 6, necesitás p+q = 5 y p·q = 6. ' +
          'Los divisores de 6 son 1·6, 2·3. De esos pares, el que suma 5 es 2 y 3. Por eso los factores son (x+2)(x+3).',
        math: 'x² + 5x + 6 = (x + 2)(x + 3)',
      },
      {
        type: 'warning',
        title: 'Siempre empezá por el factor común',
        body:
          'Si no lo sacás primero, los números quedan más grandes y la factorización se complica sin necesidad. ' +
          '2x² + 10x + 12 se ve feo, pero es 2(x² + 5x + 6) = 2(x+2)(x+3).',
      },
    ],
  },

  {
    id: 'funciones',
    number: 13,
    title: 'Funciones',
    icon: 'ƒ',
    tagline: 'Una máquina que transforma números',
    tools: ['plane', 'explorer', 'practice'],
    examples: ['y = 2x + 1', 'y = -x + 3', 'y = x/2 - 2'],
    lesson: [
      {
        type: 'idea',
        title: 'Una función es una máquina: entra un número, sale otro',
        body:
          'En y = 2x + 1, la x es lo que entra y la y es lo que sale. Le das un 2, te devuelve un 5. ' +
          'Lo importante: a cada entrada le corresponde UNA sola salida. Nunca dos.',
      },
      {
        type: 'text',
        title: 'La pendiente (m): cuánto sube o baja',
        body:
          'En y = mx + b, la m dice cuánto cambia y cada vez que x avanza 1. ' +
          'Si m = 2, cada paso a la derecha sube 2. Si m = -3, cada paso a la derecha baja 3. ' +
          'Si m es grande, la recta es empinada; si es chica, es tendida. Si m = 0, es horizontal.',
      },
      {
        type: 'text',
        title: 'El intercepto (b): dónde arranca',
        body:
          'La b es el valor de y cuando x = 0, o sea el punto donde la recta cruza el eje vertical. ' +
          'Cambiar la b sube o baja la recta entera sin cambiarle la inclinación.',
      },
      {
        type: 'compare',
        title: 'Cómo leer una recta de un vistazo',
        rows: [
          { good: 'm > 0', bad: '', note: 'creciente: sube de izquierda a derecha' },
          { good: 'm < 0', bad: '', note: 'decreciente: baja de izquierda a derecha' },
          { good: 'm = 0', bad: '', note: 'constante: recta horizontal' },
          { good: 'b = 0', bad: '', note: 'pasa por el origen (0, 0)' },
        ],
      },
      {
        type: 'text',
        title: 'La conexión con las ecuaciones',
        body:
          'Resolver 2x + 1 = 7 es lo mismo que preguntar: "¿en qué x la recta y = 2x + 1 alcanza la altura 7?". ' +
          'La solución de la ecuación es la coordenada x de ese punto. Ecuaciones y funciones son dos caras de lo mismo.',
      },
    ],
  },

  {
    id: 'plano-cartesiano',
    number: 14,
    title: 'Plano cartesiano',
    icon: '⊹',
    tagline: 'Dibujar números y ver relaciones',
    tools: ['plane', 'explorer', 'practice'],
    examples: ['y = 2x + 1'],
    lesson: [
      {
        type: 'idea',
        title: 'Dos rectas numéricas cruzadas',
        body:
          'El plano cartesiano son dos rectas numéricas perpendiculares. La horizontal es el eje x (abscisas), ' +
          'la vertical es el eje y (ordenadas), y se cruzan en el origen (0, 0).',
      },
      {
        type: 'text',
        title: 'Cómo se lee un punto',
        body:
          'Un punto se escribe (x, y) y SIEMPRE en ese orden: primero cuánto te movés en horizontal, después en vertical. ' +
          'El punto (2, 5) está 2 a la derecha y 5 arriba. El punto (5, 2) es otro punto completamente distinto.',
      },
      {
        type: 'list',
        title: 'Los cuatro cuadrantes',
        items: [
          'I: x positivo, y positivo (arriba a la derecha)',
          'II: x negativo, y positivo (arriba a la izquierda)',
          'III: x negativo, y negativo (abajo a la izquierda)',
          'IV: x positivo, y negativo (abajo a la derecha)',
        ],
      },
      {
        type: 'text',
        title: 'Qué es graficar una ecuación',
        body:
          'Graficar y = 2x + 1 es marcar TODOS los puntos (x, y) que cumplen esa relación. ' +
          'Como son infinitos y están alineados, dibujamos la recta que los contiene. ' +
          'Cada punto de esa recta es una solución de la ecuación; cada punto fuera de ella, no lo es.',
      },
    ],
  },

  {
    id: 'problemas',
    number: 15,
    title: 'Problemas aplicados',
    icon: '◈',
    tagline: 'Del enunciado en castellano a la ecuación',
    tools: ['solver', 'translator', 'practice'],
    examples: ['2x + 2(x + 5) = 50'],
    lesson: [
      {
        type: 'idea',
        title: 'La dificultad real no es resolver: es plantear',
        body:
          'Una vez que llegás a la ecuación, la app te muestra el camino completo. El trabajo verdaderamente difícil ' +
          'es el paso anterior: decidir qué representa la letra y escribir la relación que da el enunciado.',
      },
      {
        type: 'list',
        title: 'Los cinco pasos, siempre los mismos',
        items: [
          '1. Leé el problema dos veces. La segunda con lápiz.',
          '2. Definí la incógnita con una frase completa: "x = precio de un cuaderno, en pesos". No solo "x = precio".',
          '3. Escribí las demás cantidades en función de x. Si el largo tiene 5 más que el ancho: ancho = x, largo = x + 5.',
          '4. Buscá la frase que dice "es igual a" (total, suma, perímetro, en total). Ahí está tu ecuación.',
          '5. Resolvé, y volvé al enunciado: ¿la respuesta tiene sentido? Una edad no puede ser negativa.',
        ],
      },
      {
        type: 'warning',
        title: 'Contestá lo que te preguntaron',
        body:
          'Muchos problemas piden algo distinto de x. Si definiste x = ancho y te preguntan el largo, ' +
          'la respuesta es x + 5, no x. Perder puntos ahí, después de haber resuelto todo bien, duele.',
      },
      {
        type: 'text',
        title: 'Las unidades importan',
        body:
          'Si el enunciado mezcla metros y centímetros, o pesos y miles de pesos, pasá todo a la misma unidad ANTES de plantear. ' +
          'Y escribí la unidad en la respuesta final: "el ancho mide 12 metros", no "12".',
      },
    ],
  },
];

export const getTopic = (id: string): Topic | undefined => TOPICS.find((t) => t.id === id);
