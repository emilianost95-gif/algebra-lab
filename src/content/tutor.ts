/**
 * "Profe Álgebra": asistente pedagógico 100% offline.
 *
 * No es un chatbot genérico ni llama a ninguna API. Es una base de conocimiento
 * con un buscador por palabras clave, y esa decisión es deliberada:
 *
 *  - funciona sin internet y sin costo, y se publica como sitio estático;
 *  - las respuestas están escritas para enseñar, no para resolver por vos;
 *  - son siempre las mismas, así que se pueden revisar y mejorar como cualquier contenido.
 *
 * Cuando la pregunta trae una ecuación adentro, el asistente no la resuelve de una:
 * ofrece llevarla al resolutor paso a paso, que es donde está el aprendizaje.
 */

import { normalizeText } from '../engine/words';

export interface TutorEntry {
  id: string;
  /** pregunta canónica, la que se muestra como sugerencia */
  question: string;
  /** palabras clave; cuantas más aparezcan, mejor el puntaje */
  keys: string[];
  /** palabras que refuerzan mucho (valen triple) */
  strong?: string[];
  answer: string;
  followUps?: string[];
  topicId?: string;
}

export const TUTOR_KB: TutorEntry[] = [
  {
    id: 'que-es-despejar',
    question: '¿Qué significa despejar x?',
    keys: ['despejar', 'despejo', 'aislar', 'sola', 'solo', 'x'],
    strong: ['despejar', 'despejo'],
    topicId: 'ecuaciones',
    answer:
      'Despejar significa **dejar la incógnita sola de un lado del igual**, sin nada acompañándola.\n\n' +
      'Pensalo así: la x está "tapada" por operaciones. En 3x + 5, la x tiene encima una multiplicación por 3 y una suma de 5. ' +
      'Despejar es ir sacando esas capas, una por una, en orden inverso al que se pusieron.\n\n' +
      'Y cada capa se saca con la operación contraria: lo que suma se resta, lo que resta se suma, lo que multiplica se divide, ' +
      'lo que divide se multiplica. Con una condición inseparable: la operación se aplica a los DOS lados.\n\n' +
      'Cuando ya no queda nada al lado de la x, el otro lado del igual es tu respuesta.',
    followUps: ['¿Por qué tengo que hacer lo mismo a ambos lados?', '¿Cómo sé cuál es el siguiente paso?'],
  },
  {
    id: 'ambos-lados',
    question: '¿Por qué tengo que hacer lo mismo a ambos lados?',
    keys: ['ambos', 'lados', 'dos', 'lado', 'balanza', 'igualdad', 'equilibrio'],
    strong: ['ambos', 'balanza'],
    topicId: 'ecuaciones',
    answer:
      'Porque el signo **=** dice que los dos lados pesan exactamente lo mismo. Es una balanza equilibrada.\n\n' +
      'Si le sacás 5 kilos a un solo platillo, la balanza se inclina: ya no es la misma situación y la respuesta que saques va a estar mal. ' +
      'Si le sacás 5 kilos a los dos platillos, sigue equilibrada, pero ahora es más simple.\n\n' +
      'Eso es todo lo que hacemos al resolver: simplificar la balanza sin desequilibrarla nunca. ' +
      'Por eso cada paso vale para los dos lados **completos**, no para un término suelto.',
    followUps: ['¿Por qué cambio el signo?', '¿Qué significa despejar x?'],
  },
  {
    id: 'cambio-signo',
    question: '¿Por qué cambio el signo al pasar un término al otro lado?',
    keys: ['cambio', 'cambia', 'signo', 'pasar', 'paso', 'otro', 'lado', 'cambiado'],
    strong: ['signo', 'pasar'],
    topicId: 'ecuaciones',
    answer:
      'Acá va la verdad incómoda: **"pasar al otro lado" no existe**. Es un atajo para no escribir un renglón.\n\n' +
      'Mirá qué pasa de verdad en 3x + 5 = 20:\n\n' +
      '`3x + 5 - 5 = 20 - 5`  ← restamos 5 en los dos lados\n' +
      '`3x = 15`  ← del lado izquierdo 5 - 5 se hizo 0 y desapareció\n\n' +
      'El 5 no "viajó" a ninguna parte. Se canceló de un lado, y del otro lado se restó. ' +
      'Como el que estaba sumando terminó restando del otro lado, alguien resumió eso como "pasa cambiado de signo".\n\n' +
      'Mi consejo: escribí el renglón intermedio, aunque te dé pereza. Los errores de signo casi desaparecen cuando lo hacés.',
    followUps: ['¿Por qué tengo que hacer lo mismo a ambos lados?', '¿Cuáles son los errores más comunes?'],
  },
  {
    id: 'que-es-variable',
    question: '¿Qué es una variable?',
    keys: ['variable', 'letra', 'significa', 'x', 'incognita', 'representa'],
    strong: ['variable', 'incognita'],
    topicId: 'variables-constantes',
    answer:
      'Una variable es **una letra que ocupa el lugar de un número**.\n\n' +
      'Nada más que eso. La x no es un objeto raro: es un número común y corriente, solo que todavía no sabemos cuál.\n\n' +
      'Cumple dos papeles según dónde aparezca:\n\n' +
      '• En una **ecuación** (3x + 5 = 20) es una incógnita: hay un valor concreto que la hace verdadera, y lo buscamos.\n' +
      '• En una **función** (y = 3x + 5) es una variable de verdad: la movés libremente y mirás qué le pasa a y.\n\n' +
      'Y algo clave: la x se comporta como cualquier número. Todo lo que sabés de aritmética le sigue aplicando.',
    followUps: ['¿Qué diferencia hay entre una expresión y una ecuación?', '¿Qué es un coeficiente?'],
  },
  {
    id: 'que-significa-3x',
    question: '¿Qué significa 3x?',
    keys: ['3x', '2x', 'significa', 'numero', 'pegado', 'junto', 'multiplica'],
    strong: ['3x', '2x'],
    topicId: 'conceptos-basicos',
    answer:
      '**3x significa "3 por x"**, o sea 3 multiplicado por x. No es "3 más x".\n\n' +
      'En álgebra, cuando dos cosas están pegadas sin ningún signo entre ellas, se están multiplicando. ' +
      'Se escribe así por comodidad: 3·x se lee igual pero ocupa más lugar.\n\n' +
      'Esto importa muchísimo más de lo que parece. Si creés que 3x es una suma, después vas a querer sacar el 3 restando, ' +
      'y no funciona: una multiplicación se deshace **dividiendo**.\n\n' +
      'Comprobación rápida: si x = 4, entonces 3x = 12 (no 7).',
    followUps: ['¿Qué es un coeficiente?', '¿Cómo sé cuál es el siguiente paso?'],
  },
  {
    id: 'coeficiente',
    question: '¿Qué es un coeficiente?',
    keys: ['coeficiente', 'numero', 'multiplica', 'delante'],
    strong: ['coeficiente'],
    topicId: 'terminos',
    answer:
      'El coeficiente es **el número que multiplica a la letra**.\n\n' +
      'En 7x el coeficiente es 7. En -5x² el coeficiente es -5 (el signo va incluido).\n\n' +
      'Dos detalles que generan muchos errores:\n\n' +
      '• En **x** el coeficiente es **1**, aunque no se escriba. Por eso x + 3x = 4x, no 3x.\n' +
      '• En **-x** el coeficiente es **-1**.\n\n' +
      'Imagen mental: si x es "una caja", el coeficiente cuenta cuántas cajas iguales tenés.',
    followUps: ['¿Qué son términos semejantes?', '¿Qué significa 3x?'],
  },
  {
    id: 'terminos-semejantes',
    question: '¿Qué son términos semejantes y por qué no puedo sumar 3x + 5?',
    keys: ['semejantes', 'semejante', 'sumar', 'juntar', 'reducir', 'parecidos', 'iguales'],
    strong: ['semejantes', 'reducir'],
    topicId: 'reduccion',
    answer:
      'Términos semejantes son los que tienen **exactamente la misma parte literal**: las mismas letras con los mismos exponentes.\n\n' +
      '3x y -8x son semejantes. 3x y 3x² no lo son, porque x y x² son cantidades distintas.\n\n' +
      '¿Por qué 3x + 5 no se puede acortar? Porque no son la misma especie de cosa. ' +
      'Es como decir "3 sillas + 5 mesas": no podés escribirlo como "8 algo". ' +
      'Recién cuando sepas cuánto vale x vas a poder juntar todo en un solo número.\n\n' +
      'Cuando sí son semejantes, sumás los coeficientes y **la parte literal se copia igual**: 3x + 5x = 8x, no 8x².',
    followUps: ['¿Qué es un coeficiente?', '¿Cuáles son los errores más comunes?'],
  },
  {
    id: 'siguiente-paso',
    question: '¿Cómo sé cuál es el siguiente paso?',
    keys: ['siguiente', 'paso', 'primero', 'empiezo', 'empezar', 'orden', 'sigo', 'hago'],
    strong: ['siguiente', 'primero'],
    topicId: 'ecuaciones',
    answer:
      'Hay un orden fijo que funciona casi siempre. Preguntate esto, en este orden:\n\n' +
      '**1. ¿Hay paréntesis?** → aplicá la distributiva.\n' +
      '**2. ¿Hay términos semejantes en un mismo lado?** → juntalos.\n' +
      '**3. ¿Hay x en los dos lados?** → sacá el término con x del lado que tenga menos, restándolo en ambos lados.\n' +
      '**4. ¿Queda un número sumando o restando junto a la x?** → cancelalo con la operación inversa, en ambos lados.\n' +
      '**5. ¿La x tiene un coeficiente distinto de 1?** → dividí ambos lados por ese coeficiente.\n\n' +
      'La lógica de fondo: primero se limpia (paréntesis y semejantes), después se separa (letras de un lado, números del otro), ' +
      'y al final se despeja (dividir).\n\n' +
      'Y siempre, siempre: comprobá reemplazando en la ecuación **original**.',
    followUps: ['¿Qué significa despejar x?', '¿Cuáles son los errores más comunes?'],
  },
  {
    id: 'errores-comunes',
    question: '¿Cuáles son los errores más comunes?',
    keys: ['errores', 'error', 'comunes', 'equivoco', 'fallo', 'confundo', 'suelen'],
    strong: ['errores', 'error'],
    answer:
      'Estos cinco explican la enorme mayoría de los errores en álgebra básica:\n\n' +
      '**1. Distributiva incompleta.** 2(x + 3) = 2x + 3. Falta multiplicar el 3: es 2x + 6.\n\n' +
      '**2. Perder el signo del menos delante del paréntesis.** -(x - 3) = -x - 3. Es -x + 3: el menos da vuelta TODOS los signos.\n\n' +
      '**3. Pasar un término sin cambiarle el signo.** De 2x + 5 = 15 escribir 2x = 15 + 5. Es 15 - 5.\n\n' +
      '**4. Restar cuando había que dividir.** De 3x = 18 escribir x = 18 - 3. El 3 está multiplicando, así que se divide: x = 6.\n\n' +
      '**5. Sumar términos no semejantes.** 2x + 5 = 7x. No se pueden juntar.\n\n' +
      'Todos se detectan igual: **comprobá reemplazando** el resultado en la ecuación original. Si no da, hay un error arriba.',
    followUps: ['¿Por qué cambio el signo?', '¿Por qué (a+b)² no es a² + b²?'],
  },
  {
    id: 'distributiva',
    question: '¿Cómo funciona la propiedad distributiva?',
    keys: ['distributiva', 'parentesis', 'sacar', 'romper', 'multiplicar', 'afuera', 'adentro'],
    strong: ['distributiva', 'parentesis'],
    topicId: 'distributiva',
    answer:
      'La regla es **a(b + c) = ab + ac**: lo de afuera multiplica a **cada uno** de los términos de adentro.\n\n' +
      '¿Por qué funciona? Pensalo con áreas. Un rectángulo de altura a y base (b + c) se puede partir en dos rectángulos: ' +
      'uno de a×b y otro de a×c. El área total es la misma, la partas o no.\n\n' +
      'Ejemplo: 2(x + 3) = 2·x + 2·3 = 2x + 6.\n\n' +
      'Dos avisos importantes:\n\n' +
      '• No te olvides de **ningún** término de adentro. El error más común es multiplicar solo el primero.\n' +
      '• Si lo de afuera es negativo, todos los signos de adentro se dan vuelta: -3(x - 2) = -3x + 6.',
    followUps: ['¿Qué es factorizar?', '¿Cuáles son los errores más comunes?'],
  },
  {
    id: 'factorizar',
    question: '¿Qué es factorizar y para qué sirve?',
    keys: ['factorizar', 'factorizacion', 'factores', 'factor', 'comun'],
    strong: ['factorizar', 'factorizacion'],
    topicId: 'factorizacion',
    answer:
      'Factorizar es **escribir una suma como un producto**. Es el camino inverso de la distributiva.\n\n' +
      'La distributiva rompe: 2(x + 3) → 2x + 6. Factorizar arma: 2x + 6 → 2(x + 3).\n\n' +
      '**¿Para qué sirve?** Sobre todo para resolver ecuaciones. Si llegás a (x + 2)(x + 3) = 0, ' +
      'sabés que x + 2 = 0 **o** x + 3 = 0, porque la única forma de que un producto dé cero es que alguno de los factores sea cero. ' +
      'Ese razonamiento no se puede hacer mientras la expresión esté escrita como suma.\n\n' +
      'El orden en que se intenta: primero factor común, después diferencia de cuadrados, después trinomio.',
    followUps: ['¿De dónde salen los dos números al factorizar un trinomio?', '¿Cómo funciona la propiedad distributiva?'],
  },
  {
    id: 'dos-numeros-trinomio',
    question: '¿De dónde salen los dos números al factorizar x² + 5x + 6?',
    keys: ['dos', 'numeros', 'trinomio', 'donde', 'salen', 'sale', 'suman', 'multiplican'],
    strong: ['trinomio', 'dos numeros', 'donde salen'],
    topicId: 'factorizacion',
    answer:
      'No salen de la nada ni de probar al azar: salen de **desarrollar el producto general**.\n\n' +
      'Desarrollá (x + p)(x + q):\n\n' +
      '`x·x + x·q + p·x + p·q = x² + (p + q)x + pq`\n\n' +
      'Ahora comparalo con x² + 5x + 6, término por término:\n\n' +
      '• el término del medio te exige **p + q = 5**\n' +
      '• el término independiente te exige **p · q = 6**\n\n' +
      'Buscás dos números que cumplan las dos condiciones. Los divisores de 6 son 1·6 y 2·3. ' +
      'De esos pares, el que suma 5 es **2 y 3**. Por eso x² + 5x + 6 = (x + 2)(x + 3).\n\n' +
      'Truco de signos: si el término independiente es **positivo**, los dos números tienen el mismo signo (el del término del medio). ' +
      'Si es **negativo**, uno es positivo y el otro negativo.',
    followUps: ['¿Qué es factorizar y para qué sirve?', '¿Por qué (a+b)² no es a² + b²?'],
  },
  {
    id: 'cuadrado-binomio',
    question: '¿Por qué (a+b)² no es a² + b²?',
    // Esta pregunta se escribe casi entera con símbolos ("(a+b)²"), así que las claves
    // también contemplan los símbolos, no solo las palabras.
    keys: ['cuadrado', 'binomio', 'elevar', 'potencia', 'notable', 'a²', 'b²', '2ab'],
    strong: ['cuadrado', 'binomio', '(a+b)'],
    topicId: 'productos-notables',
    answer:
      'Porque el cuadrado **no se reparte** sobre una suma. Elevar al cuadrado es multiplicar la cosa entera por sí misma.\n\n' +
      '(a + b)² es (a + b)(a + b). Al distribuir salen cuatro productos:\n\n' +
      '`a·a + a·b + b·a + b·b = a² + 2ab + b²`\n\n' +
      'Los dos del medio (a·b y b·a) son iguales, y por eso se juntan en **2ab**. Ese término es el que se pierde ' +
      'cuando alguien escribe a² + b².\n\n' +
      'Comprobalo con números, que es la mejor forma de convencerse:\n\n' +
      '`(2 + 3)² = 5² = 25`\n' +
      '`2² + 3² = 4 + 9 = 13`\n\n' +
      'La diferencia es 12, que es exactamente 2·2·3.',
    followUps: ['¿Cómo funciona la propiedad distributiva?', '¿De dónde salen los dos números al factorizar un trinomio?'],
  },
  {
    id: 'inecuacion-signo',
    question: '¿Por qué se da vuelta el signo en una inecuación?',
    keys: ['inecuacion', 'desigualdad', 'vuelta', 'invertir', 'negativo', 'mayor', 'menor', 'signo'],
    strong: ['inecuacion', 'desigualdad'],
    topicId: 'inecuaciones',
    answer:
      'Solo se da vuelta al **multiplicar o dividir por un número negativo**. Sumar o restar nunca lo cambia.\n\n' +
      '¿Por qué? Porque los negativos invierten el orden de la recta numérica. Mirá:\n\n' +
      '`2 < 5` es verdadero.\n' +
      'Multiplicá los dos lados por -1: obtenés -2 y -5.\n' +
      '`-2 > -5` — se dio vuelta.\n\n' +
      'En la recta, -2 está a la **derecha** de -5, aunque 2 esté a la izquierda de 5. ' +
      'Multiplicar por un negativo es como reflejar la recta en un espejo: lo que estaba a la izquierda queda a la derecha.\n\n' +
      'Por eso -2x > 6 se transforma en x **<** -3 al dividir por -2.',
    followUps: ['¿Qué es un conjunto solución?', '¿Por qué tengo que hacer lo mismo a ambos lados?'],
  },
  {
    id: 'conjunto-solucion',
    question: '¿Qué es un conjunto solución?',
    keys: ['conjunto', 'solucion', 'soluciones', 'infinitas', 'tramo', 'recta'],
    strong: ['conjunto'],
    topicId: 'inecuaciones',
    answer:
      'Es **todos los valores que hacen verdadera la condición**, juntos.\n\n' +
      'En una ecuación de primer grado suele ser un solo número: el conjunto solución de 3x = 15 es {5}.\n\n' +
      'En una inecuación son infinitos: el conjunto solución de x > 3 son todos los números mayores que 3. ' +
      'Por eso se dibuja como un tramo sombreado en la recta numérica, no como un punto.\n\n' +
      'También puede ser **vacío** (ninguna solución, como en x + 1 = x + 2) o **todos los números** ' +
      '(infinitas soluciones, como en x + 1 = x + 1).',
    followUps: ['¿Por qué se da vuelta el signo en una inecuación?'],
  },
  {
    id: 'expresion-vs-ecuacion',
    question: '¿Qué diferencia hay entre una expresión y una ecuación?',
    keys: ['diferencia', 'expresion', 'ecuacion', 'funcion', 'entre'],
    strong: ['diferencia', 'expresion'],
    topicId: 'expresiones',
    answer:
      'La diferencia es **el signo igual**, y cambia todo lo que podés hacer con ella:\n\n' +
      '**Expresión:** `2x + 5`. No pregunta nada, no tiene solución. Se **simplifica** (se escribe más corta) o ' +
      'se **evalúa** (le das un valor a x y calculás).\n\n' +
      '**Ecuación:** `2x + 5 = 15`. Afirma que dos cosas valen lo mismo. Se **resuelve**, y la respuesta es un número.\n\n' +
      '**Función:** `y = 2x + 5`. Relaciona dos variables. Se **grafica**, y la respuesta es una recta.\n\n' +
      'Es un error frecuente intentar "resolver" 2x + 5. No hay nada que resolver ahí: falta la pregunta.',
    followUps: ['¿Qué es una variable?', '¿Qué es la pendiente de una recta?'],
  },
  {
    id: 'pendiente',
    question: '¿Qué es la pendiente de una recta?',
    keys: ['pendiente', 'inclinacion', 'm', 'sube', 'baja', 'empinada'],
    strong: ['pendiente'],
    topicId: 'funciones',
    answer:
      'La pendiente (**m** en y = mx + b) dice **cuánto cambia y cada vez que x avanza 1**.\n\n' +
      'Si m = 2: cada paso a la derecha, la recta sube 2.\n' +
      'Si m = -3: cada paso a la derecha, la recta baja 3.\n' +
      'Si m = 0: la recta es horizontal, y nunca cambia.\n\n' +
      'Cuanto más grande el valor absoluto de m, más empinada la recta.\n\n' +
      'Imagen mental: es la inclinación de una rampa. Una pendiente de 2 es una rampa que sube 2 metros cada metro que avanzás.',
    followUps: ['¿Qué es el intercepto?', '¿Cómo se lee un punto en el plano?'],
  },
  {
    id: 'intercepto',
    question: '¿Qué es el intercepto?',
    keys: ['intercepto', 'ordenada', 'origen', 'cruza', 'eje', 'b'],
    strong: ['intercepto'],
    topicId: 'funciones',
    answer:
      'El intercepto (**b** en y = mx + b) es **el valor de y cuando x = 0**: el punto donde la recta cruza el eje vertical.\n\n' +
      'En y = 2x + 1, el intercepto es 1, así que la recta pasa por el punto (0, 1).\n\n' +
      'Cambiar la b **sube o baja la recta entera** sin cambiarle la inclinación. Cambiar la m la hace girar. ' +
      'Son dos controles independientes, y en la sección "Explorar" podés moverlos con deslizadores y verlo en vivo.',
    followUps: ['¿Qué es la pendiente de una recta?'],
  },
  {
    id: 'punto-plano',
    question: '¿Cómo se lee un punto en el plano cartesiano?',
    keys: ['punto', 'plano', 'cartesiano', 'coordenadas', 'par', 'cuadrante'],
    strong: ['plano', 'coordenadas'],
    topicId: 'plano-cartesiano',
    answer:
      'Un punto se escribe **(x, y)** y siempre en ese orden: primero cuánto te movés en horizontal, después en vertical.\n\n' +
      'El punto (2, 5): te parás en el origen, caminás 2 a la derecha y después 5 hacia arriba.\n\n' +
      'El orden importa muchísimo: (2, 5) y (5, 2) son puntos completamente distintos.\n\n' +
      'Regla de signos: x positivo → derecha, x negativo → izquierda. y positivo → arriba, y negativo → abajo. ' +
      'Eso define los cuatro cuadrantes.',
    followUps: ['¿Qué es la pendiente de una recta?', '¿Qué es un sistema de ecuaciones?'],
  },
  {
    id: 'sistemas',
    question: '¿Qué es un sistema de ecuaciones?',
    keys: ['sistema', 'sistemas', 'dos', 'ecuaciones', 'simultaneas', 'cruzan', 'interseccion'],
    strong: ['sistema'],
    topicId: 'sistemas',
    answer:
      'Son **dos o más condiciones que se tienen que cumplir al mismo tiempo**.\n\n' +
      'Una sola ecuación con dos incógnitas (x + y = 10) tiene infinitas soluciones: (0,10), (1,9), (2,8)… ' +
      'Todos esos puntos forman una **recta**.\n\n' +
      'Al agregar una segunda ecuación (x - y = 2), te quedás solo con los puntos que están en las **dos** rectas a la vez. ' +
      'Normalmente hay uno solo: el punto donde se cruzan. En este caso, (6, 4).\n\n' +
      'Tres escenarios posibles: se cruzan (una solución), son paralelas (ninguna), son la misma recta (infinitas).',
    followUps: ['¿Cómo se lee un punto en el plano?', '¿Qué es un conjunto solución?'],
  },
  {
    id: 'comprobar',
    question: '¿Cómo compruebo si mi resultado está bien?',
    keys: ['comprobar', 'verificar', 'chequear', 'bien', 'correcto', 'seguro', 'resultado'],
    strong: ['comprobar', 'verificar'],
    topicId: 'ecuaciones',
    answer:
      'Reemplazando el valor en la **ecuación original** (no en un renglón intermedio, donde ya podrías arrastrar un error).\n\n' +
      'Si resolviste 3x + 5 = 20 y te dio x = 5:\n\n' +
      '`3(5) + 5 = 20`\n' +
      '`15 + 5 = 20`\n' +
      '`20 = 20` ✓\n\n' +
      'Los dos lados dan lo mismo, así que la solución es correcta.\n\n' +
      'Esta comprobación es infalible y toma treinta segundos. Es la diferencia entre "creo que me dio bien" y ' +
      '"sé que está bien". Hacela siempre, incluso en los ejercicios fáciles.',
    followUps: ['¿Cuáles son los errores más comunes?'],
  },
  {
    id: 'para-que-sirve',
    question: '¿Para qué sirve el álgebra en la vida real?',
    keys: ['sirve', 'real', 'vida', 'util', 'utilidad', 'aplicacion', 'porque', 'estudiar'],
    strong: ['sirve', 'vida'],
    answer:
      'El álgebra es la herramienta para **responder preguntas cuando falta un dato**.\n\n' +
      'Ejemplos concretos, sin inventar nada:\n\n' +
      '• Sabés que gastaste $47.000 en 5 cosas iguales más un envío de $7.000. ¿Cuánto salió cada cosa? → 5x + 7000 = 47000\n' +
      '• Una promo te da 20% de descuento y pagaste $12.000. ¿Cuál era el precio original? → 0,8x = 12000\n' +
      '• Cobrás una visita fija más un monto por hora. ¿Cuántas horas trabajaste según la factura? → 500x + 3000 = 8000\n\n' +
      'Y más allá de las cuentas: el álgebra entrena una forma de pensar. Ponerle nombre a lo que no sabés, ' +
      'escribir las relaciones entre las cosas y transformarlas paso a paso sin romper nada. ' +
      'Eso mismo es programar, es presupuestar y es diagnosticar una falla.',
    followUps: ['¿Cómo planteo un problema con palabras?'],
  },
  {
    id: 'plantear-problema',
    question: '¿Cómo planteo un problema con palabras?',
    keys: ['plantear', 'problema', 'palabras', 'enunciado', 'texto', 'traducir'],
    strong: ['plantear', 'enunciado', 'problema con palabras'],
    topicId: 'problemas',
    answer:
      'Cinco pasos, y el orden importa:\n\n' +
      '**1.** Leelo dos veces. La segunda, con lápiz en la mano.\n\n' +
      '**2.** Definí la incógnita con una frase completa: *"x = precio de un cuaderno, en pesos"*. ' +
      'No sirve poner solo "x = precio": después no vas a saber de qué precio hablabas.\n\n' +
      '**3.** Escribí las demás cantidades **en función de x**. Si el largo tiene 5 más que el ancho: ancho = x, largo = x + 5.\n\n' +
      '**4.** Buscá la frase que dice "es igual a". Aparece disfrazada de "en total", "la suma", "el perímetro", "gastó". ' +
      'Ahí está tu ecuación.\n\n' +
      '**5.** Resolvé y **volvé al enunciado**. ¿Te preguntaban x o te preguntaban otra cosa? ¿La respuesta tiene sentido? ' +
      'Una edad no puede dar negativa.',
    followUps: ['¿Para qué sirve el álgebra en la vida real?', '¿Cómo compruebo si mi resultado está bien?'],
  },
  {
    id: 'orden-operaciones',
    question: '¿Qué operación hago primero?',
    keys: ['operacion', 'primero', 'orden', 'jerarquia', 'prioridad', 'antes'],
    strong: ['orden', 'jerarquia', 'operacion hago', 'operacion primero', 'orden de las operaciones'],
    topicId: 'conceptos-basicos',
    answer:
      'El orden de las operaciones es siempre el mismo, en álgebra y en aritmética:\n\n' +
      '**1.** Lo que está dentro de **paréntesis**\n' +
      '**2.** **Potencias** y raíces\n' +
      '**3.** **Multiplicaciones y divisiones**, de izquierda a derecha\n' +
      '**4.** **Sumas y restas**, de izquierda a derecha\n\n' +
      'Ejemplo: 2 + 3·4 = 2 + 12 = 14, **no** 5·4 = 20.\n\n' +
      'Ojo con un matiz: al **resolver una ecuación** vas en orden inverso, deshaciendo. ' +
      'Primero cancelás sumas y restas, y al final dividís por el coeficiente. ' +
      'Es como desvestirse: el orden es el contrario al de vestirse.',
    followUps: ['¿Cómo sé cuál es el siguiente paso?'],
  },
  {
    id: 'negativos',
    question: '¿Cómo manejo los signos negativos?',
    keys: ['negativo', 'negativos', 'menos', 'signos', 'resta'],
    strong: ['negativo', 'negativos'],
    answer:
      'Tres reglas y un consejo.\n\n' +
      '**1. El signo pertenece al término que le sigue.** En 5x - 8x, el segundo término es -8x. ' +
      'Si te llevás el signo puesto, no te confundís.\n\n' +
      '**2. Menos por menos da más.** -3·(-4) = 12. Y menos por más da menos: -3·4 = -12.\n\n' +
      '**3. Un menos delante de un paréntesis es un -1 multiplicando**, así que da vuelta todos los signos de adentro: ' +
      '-(x - 3) = -x + 3.\n\n' +
      '**El consejo:** cuando reemplaces un valor negativo, usá paréntesis. Si x = -3, entonces x² = (-3)² = 9. ' +
      'Sin el paréntesis, -3² se lee como -(3²) = -9, que es otra cosa.',
    followUps: ['¿Cuáles son los errores más comunes?', '¿Cómo funciona la propiedad distributiva?'],
  },
  {
    id: 'fraccion-resultado',
    question: '¿Está mal si me da una fracción?',
    keys: ['fraccion', 'decimal', 'fea', 'no da entero', 'raro'],
    strong: ['fraccion'],
    answer:
      'No, está perfectamente bien. **La mayoría de las ecuaciones reales dan fracciones.**\n\n' +
      'Que 3x = 1 dé x = 1/3 no es un error: es la respuesta exacta. De hecho 1/3 es *más* preciso que 0,333…, ' +
      'que es una aproximación cortada.\n\n' +
      'En Álgebra Lab los resultados se muestran siempre como fracción exacta, y al lado la aproximación decimal ' +
      'para que tengas idea del tamaño.\n\n' +
      'Lo único que sí conviene: dejar la fracción **simplificada** (6/8 se escribe 3/4) y con el signo adelante (-1/2, no 1/-2).',
    followUps: ['¿Cómo compruebo si mi resultado está bien?'],
  },
  {
    id: 'sin-solucion',
    question: '¿Qué pasa si la x se cancela sola?',
    keys: ['cancela', 'desaparece', 'sin solucion', 'infinitas', 'se va', '0=0'],
    strong: ['cancela', 'desaparece'],
    topicId: 'ecuaciones',
    answer:
      'Que la incógnita desaparezca no significa que te equivocaste. Significa una de dos cosas, y hay que mirar qué quedó:\n\n' +
      '**Quedó algo verdadero** (por ejemplo 0 = 0): la ecuación se cumple **siempre**, para cualquier valor de x. ' +
      'Se llama identidad. Pasa cuando los dos lados eran en realidad la misma expresión escrita distinto: x + 1 = x + 1.\n\n' +
      '**Quedó algo falso** (por ejemplo 0 = 5): la ecuación **no se cumple nunca**, no hay ninguna solución. ' +
      'Pasa cuando la condición se contradice a sí misma: x + 1 = x + 2 pide que un número sea igual a sí mismo más uno.\n\n' +
      'En los dos casos la respuesta correcta no es un número, es una frase: "infinitas soluciones" o "sin solución".',
    followUps: ['¿Qué es un conjunto solución?'],
  },
  {
    id: 'estudiar',
    question: '¿Cómo estudio álgebra si estoy empezando de cero?',
    keys: ['estudiar', 'aprender', 'cero', 'empezando', 'consejo', 'practicar', 'mejorar'],
    strong: ['estudiar', 'aprender'],
    answer:
      'Cuatro cosas que hacen la diferencia:\n\n' +
      '**1. No saltees los conceptos básicos.** El 90% de los problemas con ecuaciones son en realidad problemas con ' +
      'términos semejantes o con signos. Si eso está flojo, todo lo de arriba se cae.\n\n' +
      '**2. Escribí todos los pasos.** Sí, todos, incluso los "obvios". El renglón intermedio con la operación en ambos lados ' +
      'es donde se aprende de verdad, y es donde aparecen los errores antes de que se propaguen.\n\n' +
      '**3. Comprobá siempre.** Te da certeza y te enseña a detectar tus propios errores sin depender de nadie.\n\n' +
      '**4. Poca cantidad, mucha frecuencia.** Cinco ejercicios por día durante dos semanas rinden muchísimo más ' +
      'que setenta ejercicios el domingo. El álgebra se consolida con repetición espaciada, no con maratones.\n\n' +
      'Y usá el modo **Inténtalo tú**: equivocarte y que te expliquen por qué es la forma más rápida de aprender.',
    followUps: ['¿Cuáles son los errores más comunes?', '¿Para qué sirve el álgebra en la vida real?'],
  },
];

export interface TutorAnswer {
  entry?: TutorEntry;
  /** puntaje de confianza 0..1 */
  score: number;
  /** cuando no hay match claro */
  fallback?: string;
  suggestions: string[];
  /** si la pregunta traía una ecuación adentro */
  detectedMath?: string;
}

const MATH_RE = /[a-z]?\s*[-+*/^]?\s*\d*\s*[a-z]\s*[-+*/^=<>]/i;

/** Busca la mejor respuesta para la pregunta del estudiante. */
export function askTutor(question: string): TutorAnswer {
  const q = normalizeText(question);
  const words = new Set(q.split(/[^a-z0-9²]+/).filter(Boolean));

  // El estudiante escribe "compruebo" y la clave dice "comprobar"; "planteo" y "plantear".
  // Comparar también por raíz (los primeros 5 caracteres) evita tener que listar todas
  // las conjugaciones posibles de cada verbo.
  const stem = (w: string) => w.slice(0, 5);
  const stems = new Set([...words].map(stem));
  const hits = (k: string) => words.has(k) || q.includes(k) || (k.length >= 6 && stems.has(stem(k)));

  let best: TutorEntry | undefined;
  let bestScore = 0;

  for (const entry of TUTOR_KB) {
    let score = 0;
    for (const k of entry.keys) if (hits(k)) score += 1;
    // Una clave de varias palabras ("dos numeros", "donde salen") es evidencia mucho más
    // fuerte que una palabra suelta: distingue la pregunta específica de la general.
    // Sin esto, "¿de dónde salen los dos números al factorizar…?" caía en la respuesta
    // genérica sobre factorización.
    for (const k of entry.strong ?? []) if (hits(k)) score += k.includes(' ') ? 8 : 3;
    const normalized = score / (entry.keys.length + (entry.strong?.length ?? 0) * 3);
    if (score > 0 && normalized > bestScore) {
      bestScore = normalized;
      best = entry;
    }
  }

  const detectedMath = MATH_RE.test(question) ? question.match(/[^¿?]*[a-z][^¿?]*/i)?.[0]?.trim() : undefined;

  if (best && bestScore >= 0.18) {
    return {
      entry: best,
      score: bestScore,
      suggestions: best.followUps ?? defaultSuggestions(),
      detectedMath,
    };
  }

  return {
    score: bestScore,
    fallback:
      'Esa no la tengo respondida todavía. Soy un profe con una lista finita de temas: ' +
      'sé explicar conceptos de álgebra básica, no resolver cualquier cosa.\n\n' +
      (detectedMath
        ? 'Eso sí: veo que escribiste una expresión. Si la llevás al **Resolutor paso a paso**, te muestro cada transformación ' +
          'con su explicación, que es donde realmente se aprende.\n\n'
        : '') +
      'Probá con alguna de estas, o reformulá usando palabras como *despejar*, *signo*, *distributiva*, *pendiente*, *factorizar*:',
    suggestions: defaultSuggestions(),
    detectedMath,
  };
}

function defaultSuggestions(): string[] {
  return [
    '¿Qué significa despejar x?',
    '¿Por qué cambio el signo?',
    '¿Cómo sé cuál es el siguiente paso?',
    '¿Cuáles son los errores más comunes?',
  ];
}

/** Las preguntas destacadas que se muestran al abrir el asistente. */
export const FEATURED_QUESTIONS = [
  '¿Qué significa despejar x?',
  '¿Por qué tengo que hacer lo mismo a ambos lados?',
  '¿Por qué cambio el signo?',
  '¿Qué es una variable?',
  '¿Qué significa 3x?',
  '¿Cómo sé cuál es el siguiente paso?',
  '¿Cuáles son los errores más comunes?',
  '¿Por qué (a+b)² no es a² + b²?',
  '¿Para qué sirve el álgebra en la vida real?',
];
