/** Glosario interactivo. Cada término tiene definición simple, ejemplo y, cuando se puede, una imagen mental. */

export interface GlossaryTerm {
  term: string;
  short: string;
  definition: string;
  example: string;
  /** cómo visualizarlo */
  visual?: string;
  related?: string[];
  topicId?: string;
}

export const GLOSSARY: GlossaryTerm[] = [
  {
    term: 'Variable',
    short: 'Una letra que representa un número que puede cambiar',
    definition:
      'Es un símbolo (normalmente una letra) que ocupa el lugar de un número. Se llama variable porque su valor puede variar: ' +
      'no está fijo. En una función, la variable recorre muchos valores; en una ecuación, tiene un valor concreto que hay que descubrir.',
    example: 'En 3x + 5, la letra x es la variable.',
    visual: 'Pensala como una caja vacía donde después vas a poner un número.',
    related: ['Constante', 'Incógnita', 'Coeficiente'],
    topicId: 'variables-constantes',
  },
  {
    term: 'Constante',
    short: 'Un número que no cambia',
    definition:
      'Un valor fijo dentro de una expresión. No depende de nada: siempre vale lo mismo, mires cuando lo mires.',
    example: 'En 3x + 5, el 3 y el 5 son constantes.',
    visual: 'Es un número escrito con tinta permanente; la variable está escrita con lápiz.',
    related: ['Variable', 'Término independiente'],
    topicId: 'variables-constantes',
  },
  {
    term: 'Término independiente',
    short: 'El término que no tiene letra',
    definition:
      'Es el término de la expresión que no lleva ninguna variable: un número solo. Se llama "independiente" ' +
      'porque su valor no depende de cuánto valga la incógnita.',
    example: 'En 3x² - 2x + 7, el término independiente es 7.',
    visual: 'En la balanza son las fichas sueltas, las que sabés exactamente cuánto pesan.',
    related: ['Término', 'Constante'],
    topicId: 'terminos',
  },
  {
    term: 'Incógnita',
    short: 'El valor desconocido que estamos buscando',
    definition:
      'Es la variable de una ecuación, pero con un papel específico: representa un número concreto que todavía no conocemos ' +
      'y que la ecuación nos permite encontrar. Toda incógnita es una variable, pero no toda variable es una incógnita.',
    example: 'En 3x + 5 = 20, x es la incógnita y vale 5.',
    related: ['Variable', 'Ecuación', 'Despejar'],
    topicId: 'ecuaciones',
  },
  {
    term: 'Coeficiente',
    short: 'El número que multiplica a la letra',
    definition:
      'Es el factor numérico de un término. Dice cuántas veces se toma la parte literal. ' +
      'Cuando no se escribe ningún número, el coeficiente es 1 (y si hay un signo menos, es -1).',
    example: 'En -7x², el coeficiente es -7. En x, el coeficiente es 1.',
    visual: 'Si x es "una caja", entonces 3x son "tres cajas iguales".',
    related: ['Término', 'Parte literal'],
    topicId: 'terminos',
  },
  {
    term: 'Término',
    short: 'Cada bloque que se suma o se resta',
    definition:
      'Una parte de la expresión separada del resto por un + o un -. Adentro de un término puede haber multiplicaciones, ' +
      'divisiones y potencias, pero nunca una suma suelta.',
    example: 'En 4x² - 3x + 7 hay tres términos: 4x², -3x y 7.',
    related: ['Coeficiente', 'Términos semejantes', 'Parte literal'],
    topicId: 'terminos',
  },
  {
    term: 'Términos semejantes',
    short: 'Términos con exactamente la misma parte literal',
    definition:
      'Dos términos son semejantes si sus letras y sus exponentes coinciden exactamente. Solo los términos semejantes ' +
      'se pueden sumar o restar entre sí; el coeficiente cambia, la parte literal se copia igual.',
    example: '3x y -8x son semejantes (dan -5x). 3x y 3x² NO lo son.',
    visual: '3 sillas + 5 sillas = 8 sillas. 3 sillas + 5 mesas no se puede acortar.',
    related: ['Término', 'Parte literal'],
    topicId: 'reduccion',
  },
  {
    term: 'Parte literal',
    short: 'Las letras de un término con sus exponentes',
    definition: 'Todo lo que no es el coeficiente: las variables con las potencias a las que están elevadas.',
    example: 'En -5x²y, la parte literal es x²y.',
    related: ['Coeficiente', 'Grado'],
    topicId: 'terminos',
  },
  {
    term: 'Expresión algebraica',
    short: 'Combinación de números, letras y operaciones, sin signo igual',
    definition:
      'Una receta de cálculo. No se "resuelve" porque no pregunta nada: se simplifica (se escribe más corta) o ' +
      'se evalúa (se le da un valor a la letra y se calcula).',
    example: '2x + 3y - 5 es una expresión. 2x + 3 = 9 ya es una ecuación.',
    related: ['Ecuación', 'Término'],
    topicId: 'expresiones',
  },
  {
    term: 'Ecuación',
    short: 'Una igualdad con al menos una incógnita',
    definition:
      'Una afirmación de que dos expresiones valen lo mismo. Resolverla es encontrar el valor (o los valores) ' +
      'de la incógnita que hacen verdadera esa igualdad.',
    example: '3x + 5 = 20 es una ecuación; su solución es x = 5.',
    visual: 'Una balanza equilibrada: los dos platillos pesan lo mismo.',
    related: ['Incógnita', 'Solución', 'Despejar'],
    topicId: 'ecuaciones',
  },
  {
    term: 'Ecuaciones equivalentes',
    short: 'Ecuaciones distintas con la misma solución',
    definition:
      'Dos ecuaciones son equivalentes si tienen exactamente el mismo conjunto solución. Cada paso de una resolución ' +
      'produce una ecuación equivalente a la anterior: por eso el número que resuelve la última también resuelve la primera.',
    example: '2x + 5 = 15, 2x = 10 y x = 5 son las tres equivalentes.',
    related: ['Ecuación', 'Propiedad uniforme'],
    topicId: 'ecuaciones',
  },
  {
    term: 'Despejar',
    short: 'Dejar la incógnita sola de un lado del igual',
    definition:
      'Aplicar operaciones inversas a ambos lados hasta que la incógnita quede aislada. ' +
      'Cada operación que "molesta" se deshace con su inversa: la suma con la resta, la multiplicación con la división.',
    example: 'De 3x = 18 se despeja x dividiendo ambos lados por 3: x = 6.',
    related: ['Ecuación', 'Propiedad uniforme'],
    topicId: 'ecuaciones',
  },
  {
    term: 'Propiedad uniforme',
    short: 'Lo que hago de un lado, lo hago del otro',
    definition:
      'Si a = b, entonces a + k = b + k, a - k = b - k, a·k = b·k y a÷k = b÷k (con k ≠ 0). ' +
      'Es la regla que justifica absolutamente todos los pasos de una resolución.',
    example: 'De 3x + 5 = 20 restamos 5 en ambos lados: 3x = 15.',
    visual: 'Sacarle el mismo peso a los dos platillos de la balanza.',
    related: ['Ecuación', 'Despejar'],
    topicId: 'ecuaciones',
  },
  {
    term: 'Solución',
    short: 'El valor que hace verdadera la igualdad',
    definition:
      'El número (o el par de números, en un sistema) que al reemplazarlo en la ecuación hace que los dos lados den lo mismo. ' +
      'Comprobar la solución es reemplazar y verificar.',
    example: 'x = 5 es solución de 3x + 5 = 20 porque 3(5) + 5 = 20 ✓',
    related: ['Ecuación', 'Conjunto solución'],
    topicId: 'ecuaciones',
  },
  {
    term: 'Factor',
    short: 'Cada cosa que se multiplica en un producto',
    definition: 'En un producto, cada uno de los elementos que se multiplican entre sí.',
    example: 'En 3·x·(x+2) hay tres factores: 3, x y (x+2).',
    related: ['Producto', 'Factorizar'],
    topicId: 'factorizacion',
  },
  {
    term: 'Producto',
    short: 'El resultado de multiplicar',
    definition: 'Lo que se obtiene al multiplicar dos o más factores.',
    example: 'El producto de (x+2) y (x+3) es x² + 5x + 6.',
    related: ['Factor', 'Propiedad distributiva'],
    topicId: 'productos-notables',
  },
  {
    term: 'Factorizar',
    short: 'Escribir una suma como un producto',
    definition:
      'El camino inverso de la distributiva. Sirve sobre todo para resolver ecuaciones: si un producto vale cero, ' +
      'alguno de sus factores tiene que ser cero.',
    example: 'x² + 5x + 6 = (x + 2)(x + 3)',
    visual: 'Un rectángulo cuyo área es el trinomio y cuyos lados son los factores.',
    related: ['Factor', 'Propiedad distributiva'],
    topicId: 'factorizacion',
  },
  {
    term: 'Propiedad distributiva',
    short: 'Lo de afuera multiplica a todo lo de adentro',
    definition: 'a(b + c) = ab + ac. Es la regla que permite sacar paréntesis sin cambiar el valor de la expresión.',
    example: '2(x + 3) = 2x + 6',
    visual: 'Un rectángulo de altura a y base (b+c) partido en dos rectángulos.',
    related: ['Factorizar', 'Producto'],
    topicId: 'distributiva',
  },
  {
    term: 'Función',
    short: 'Una máquina que a cada entrada le asigna una única salida',
    definition:
      'Una relación entre dos variables donde a cada valor de x le corresponde exactamente un valor de y. ' +
      'Se escribe y = f(x) y se dibuja en el plano cartesiano.',
    example: 'y = 2x + 1: si entra 2, sale 5.',
    related: ['Pendiente', 'Intercepto', 'Variable'],
    topicId: 'funciones',
  },
  {
    term: 'Pendiente',
    short: 'Cuánto sube o baja la recta por cada paso a la derecha',
    definition:
      'En y = mx + b, la m es la pendiente. Indica el cambio en y cuando x aumenta 1. ' +
      'Positiva: la recta sube. Negativa: baja. Cero: horizontal.',
    example: 'En y = 2x + 1 la pendiente es 2: cada paso a la derecha, sube 2.',
    visual: 'La inclinación de una rampa.',
    related: ['Función', 'Intercepto'],
    topicId: 'funciones',
  },
  {
    term: 'Intercepto',
    short: 'Dónde la recta cruza el eje vertical',
    definition: 'En y = mx + b, la b es el intercepto: el valor de y cuando x = 0.',
    example: 'En y = 2x + 1 el intercepto es 1: la recta pasa por (0, 1).',
    related: ['Pendiente', 'Función'],
    topicId: 'funciones',
  },
  {
    term: 'Grado',
    short: 'El exponente más alto que aparece',
    definition:
      'De un término, es la suma de los exponentes de sus letras. De un polinomio, es el mayor grado entre sus términos. ' +
      'El grado te dice qué tipo de ecuación tenés y cómo se resuelve.',
    example: '3x + 5 es de grado 1 (lineal). x² - 4 es de grado 2 (cuadrática).',
    related: ['Término', 'Parte literal'],
    topicId: 'terminos',
  },
  {
    term: 'Monomio, binomio, trinomio',
    short: 'Expresiones de uno, dos o tres términos',
    definition: 'Clasificación por cantidad de términos. Con más de tres se habla simplemente de polinomio.',
    example: '5x² es monomio; x + 3 es binomio; x² + 5x + 6 es trinomio.',
    related: ['Término'],
    topicId: 'expresiones',
  },
  {
    term: 'Conjunto solución',
    short: 'Todos los valores que cumplen la condición',
    definition:
      'En una ecuación de primer grado suele ser un único número. En una inecuación es un tramo entero de la recta numérica. ' +
      'Puede también ser vacío (ninguna solución) o todos los reales (infinitas).',
    example: 'Para x > 3, el conjunto solución son todos los números mayores que 3.',
    related: ['Solución', 'Inecuación'],
    topicId: 'inecuaciones',
  },
  {
    term: 'Inecuación',
    short: 'Como una ecuación, pero con <, >, ≤ o ≥',
    definition:
      'Una desigualdad con incógnita. Se resuelve casi igual que una ecuación, con una sola regla extra: ' +
      'al multiplicar o dividir por un número negativo, el signo se da vuelta.',
    example: '2x + 1 > 7 tiene como solución x > 3.',
    related: ['Conjunto solución', 'Ecuación'],
    topicId: 'inecuaciones',
  },
  {
    term: 'Plano cartesiano',
    short: 'Dos rectas numéricas cruzadas donde se dibujan puntos y funciones',
    definition:
      'Un sistema de dos ejes perpendiculares: el horizontal (x, abscisas) y el vertical (y, ordenadas), ' +
      'que se cruzan en el origen (0, 0). Cada punto se identifica con un par ordenado (x, y), y siempre en ese orden.',
    example: 'El punto (2, 5) está 2 unidades a la derecha y 5 hacia arriba.',
    visual: 'Como las coordenadas de un mapa: primero cuánto te movés a lo ancho, después a lo alto.',
    related: ['Función', 'Pendiente', 'Intercepto'],
    topicId: 'plano-cartesiano',
  },
  {
    term: 'Sistema de ecuaciones',
    short: 'Dos o más ecuaciones que se cumplen a la vez',
    definition:
      'Un conjunto de condiciones simultáneas. La solución es el par (o la tupla) que satisface todas al mismo tiempo. ' +
      'Geométricamente, el punto donde se cruzan las rectas.',
    example: 'x + y = 10 y x - y = 2 tienen como solución (6, 4).',
    related: ['Ecuación', 'Plano cartesiano'],
    topicId: 'sistemas',
  },
];

export const findTerm = (name: string): GlossaryTerm | undefined =>
  GLOSSARY.find((t) => t.term.toLowerCase() === name.toLowerCase());
