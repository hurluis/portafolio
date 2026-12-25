import type { ChecksContent } from "@/modules/quality";
import { both } from "@/shared/kernel/language";

/**
 * Las pruebas que escribí en CocinaCompartida y que pasaron en su última corrida: 388 de la interfaz,
 * 76 del servidor, 79 en el navegador y 18 que califica una IA.
 */
export const testRun = {
  count: 388 + 76 + 79 + 18,
  captions: [
    {
      from: 0,
      to: 0.16,
      title: both("Cada ficha es una prueba mía", "Every domino is a test I wrote"),
      text: both(
        "Son 561, todas de CocinaCompartida. Un cambio en el código empuja la primera, y la que pasa empuja a la siguiente.",
        "All 561 are from CocinaCompartida. A change in the code pushes the first one, and each test that passes pushes the next.",
      ),
    },
    {
      from: 0.2,
      to: 0.42,
      title: both("Las rápidas van primero", "Fast ones go first"),
      text: both(
        "388 revisan la interfaz pieza por pieza, en medio segundo. Otras 79 abren la página y la usan como una persona.",
        "388 check the interface piece by piece, in half a second. Another 79 open the page and use it like a person.",
      ),
    },
    {
      from: 0.48,
      to: 0.67,
      title: both("Si una falla, todo se detiene", "If one fails, everything stops"),
      text: both(
        "El error se arregla aquí, antes de que lo vea alguien que usa la página.",
        "The bug gets fixed here, before anyone using the site sees it.",
      ),
    },
    {
      from: 0.76,
      to: 2,
      title: both("Pasan todas, y se publica", "They all pass, and it ships"),
      text: both(
        "Así puedo cambiar una página en uso sin dañar lo que ya funcionaba.",
        "That’s how I can change a live site without breaking what already worked.",
      ),
    },
  ],
} as const;

/** Los casos salen de las pruebas de cada proyecto, dichos en palabras sencillas. */
export const quality: ChecksContent = {
  title: both("Lo pruebo por todos los lados", "I test it from every side"),
  lead: both(
    "Uso de ejemplo la tienda de un cliente, y cada revisión dice en qué proyecto la hice. Las automatizo para que corran con cada cambio, en GitHub Actions o en Jenkins.",
    "I use a client’s store as the example, and each check says which project I did it in. I automate them to run with every change, on GitHub Actions or Jenkins.",
  ),
  screen: {
    image: "images/store-desktop.jpg",
    width: 1920,
    height: 1200,
    alt: both(
      "Página de un producto en la tienda Jorge H. Restrepo",
      "A product page in the Jorge H. Restrepo store",
    ),
  },
  usedIn: both("Lo hice en", "I did it in"),
  checks: [
    {
      id: "design",
      name: both("Diseño de casos", "Test design"),
      question: both("¿Qué debería pasar en cada caso?", "What should happen in each case?"),
      text: both(
        "Antes de automatizar escribo los casos. Con caja negra miro lo que ve el usuario, y con caja blanca recorro cada camino del código.",
        "Before automating, I write the cases. Black-box ones cover what users see, and white-box ones follow every path in the code.",
      ),
      marks: [[21.2, 1.2, 43.2, 6.2]],
      cases: [
        both("Busca «Tacos» y solo salen tacos", "Search “Tacos” and only tacos come up"),
        both("Busca algo que no existe y lo dice", "Search for nothing real and it says so"),
        both("Un diagrama y todos sus caminos", "One diagram, and every path through it"),
      ],
      projectIds: ["cocina-compartida", "xwiki"],
    },
    {
      id: "unit",
      name: both("Unitarias", "Unit"),
      question: both("¿Cada pieza hace bien su trabajo?", "Does each piece do its job?"),
      text: both(
        "Pruebo cada pieza sola, con todos sus casos. Aquí, la que decide cuánto vale un producto.",
        "I test each piece on its own, with all its cases. Here, the one that decides a product’s price.",
      ),
      marks: [[55.8, 60.6, 13.8, 5.8]],
      cases: [
        both("Sin oferta, cobra el precio normal", "With no deal, it charges the regular price"),
        both("Con oferta vigente, muestra el ahorro", "With an active deal, it shows the saving"),
        both("Si la oferta vence hoy, todavía vale", "If the deal ends today, it still counts"),
      ],
      projectIds: ["tienda", "xwiki", "cocina-compartida", "mi-boleta"],
    },
    {
      id: "integration",
      name: both("Integración", "Integration"),
      question: both("¿Las piezas se entienden entre sí?", "Do the pieces understand each other?"),
      text: both(
        "El catálogo guarda y lee de una base de datos PostgreSQL de verdad, no de una imitación.",
        "The catalog saves to and reads from a real PostgreSQL database, not an imitation.",
      ),
      marks: [
        [3.6, 13.4, 49, 76],
        [55.8, 28.6, 37, 19.8],
      ],
      cases: [
        both(
          "Guarda un producto con sus fotos en orden",
          "Saves a product with its photos in order",
        ),
        both("Si un cambio falla, no cambia ninguno", "If one change fails, none goes through"),
        both("Sin sesión, la base no deja escribir", "With no session, the database won’t write"),
      ],
      projectIds: ["tienda"],
    },
    {
      id: "api",
      name: both("API y permisos", "API and permissions"),
      question: both("¿El servidor contesta lo correcto?", "Does the server answer correctly?"),
      text: both(
        "Le hablo directo al servidor, sin pasar por la pantalla, y también intento lo que no debería poder hacer.",
        "I talk straight to the server, skipping the screen, and I also try what I shouldn’t be allowed to do.",
      ),
      marks: [[55.8, 67, 38.5, 7.6]],
      cases: [
        both("Si el dato no existe, responde 404", "If the record doesn’t exist, it answers 404"),
        both("Sin permiso, no deja cambiarlo", "Without permission, it can’t be changed"),
        both("Sin permiso, no se borra y sigue ahí", "Without permission, it isn’t deleted"),
      ],
      projectIds: ["xwiki", "cocina-compartida"],
    },
    {
      id: "end-to-end",
      name: both("De principio a fin", "End to end"),
      question: both(
        "¿El cliente logra lo que vino a hacer?",
        "Can customers do what they came for?",
      ),
      text: both(
        "Un robot usa la página como una persona. Lo hago con Playwright, Cypress y Cucumber, donde la prueba se lee como una historia.",
        "A robot uses the page like a person would. I use Playwright, Cypress and Cucumber, where the test reads like a story.",
      ),
      marks: [
        [21.2, 1.2, 43.2, 6.2],
        [56.4, 67.4, 18.6, 6.7],
        [88.4, 1.6, 9, 5.4],
      ],
      ordered: true,
      cases: [
        both("Busca y encuentra resultados", "Searches and finds results"),
        both("Arma el carrito con varios productos", "Fills the cart with several products"),
        both("Abre WhatsApp con el pedido y el precio", "Opens WhatsApp with the order and price"),
      ],
      projectIds: ["tienda", "xwiki", "cocina-compartida", "portafolio"],
    },
    {
      id: "regression",
      name: both("Regresión", "Regression"),
      question: both("¿Lo que servía sigue sirviendo?", "Does what worked still work?"),
      text: both(
        "Un arreglo puede dañar otra cosa. Por eso repito las pruebas de siempre después de cada cambio.",
        "A fix can break something else, so I run the same tests again after every change.",
      ),
      marks: [[1.6, 10.8, 96.8, 81.2]],
      cases: [
        both("Al recargar, el «me gusta» sigue ahí", "After a reload, the like is still there"),
        both("Los «me gusta» nunca bajan de cero", "Likes never drop below zero"),
        both("Al quitar el filtro, vuelve todo", "Clear the filter and everything comes back"),
      ],
      projectIds: ["cocina-compartida", "tienda"],
    },
    {
      id: "security",
      name: both("Seguridad", "Security"),
      question: both("¿Aguanta si alguien la ataca?", "Does it hold up under attack?"),
      text: both(
        "Hago lo que haría alguien con malas intenciones: meter código en el buscador, usar una sesión falsa o cambiar algo que no es mío.",
        "I do what someone with bad intentions would: put code in the search box, use a fake session or change what isn’t mine.",
      ),
      marks: [[21.2, 1.2, 43.2, 6.2]],
      cases: [
        both("El código en el buscador no se ejecuta", "Code in the search box doesn’t run"),
        both("Con una sesión falsa, no deja entrar", "A fake session is turned away"),
        both("Editar lo de otra persona da error 403", "Editing someone else’s data gives a 403"),
      ],
      projectIds: ["cocina-compartida"],
    },
    {
      id: "ai",
      name: both("Con inteligencia artificial", "With AI"),
      question: both("¿Se entiende sin instrucciones?", "Is it clear without instructions?"),
      text: both(
        "Con Stagehand le digo a la IA qué hacer en una frase y ella busca cómo. Con DeepEval, un modelo Llama califica si el contenido es fiel, viene al caso y no ofende.",
        "With Stagehand I tell the AI what to do in one sentence and it finds how. With DeepEval, a Llama model grades whether content is faithful, relevant and inoffensive.",
      ),
      marks: [[56.4, 67.4, 18.6, 6.7]],
      cases: [
        both("«Haz clic en el botón para iniciar sesión»", "“Click the button to log in”"),
        both(
          "Los pasos de la receta usan sus ingredientes",
          "The recipe’s steps use its ingredients",
        ),
        both(
          "Propuso un caso que no tenía y lo agregué",
          "It suggested a case I’d missed, and I added it",
        ),
      ],
      projectIds: ["xwiki", "cocina-compartida"],
    },
    {
      id: "performance",
      name: both("Rendimiento", "Performance"),
      question: both("¿Responde a tiempo?", "Does it answer in time?"),
      text: both(
        "El tiempo también tiene un límite. Si una respuesta se demora más de lo acordado, la prueba falla.",
        "Time has a limit too. If an answer takes longer than agreed, the test fails.",
      ),
      marks: [[1.6, 10.8, 96.8, 81.2]],
      cases: [
        both("Leer un dato tarda menos de 2 segundos", "Reading a record takes under 2 seconds"),
        both("Leer la lista tarda menos de 2 segundos", "Reading the list takes under 2 seconds"),
        both("La lista sale en una sola consulta", "The list comes from a single query"),
      ],
      projectIds: ["xwiki", "cocina-compartida"],
    },
    {
      id: "accessibility",
      name: both("Accesibilidad", "Accessibility"),
      question: both("¿La puede usar cualquier persona?", "Can anyone use it?"),
      text: both(
        "Que sirva para quien navega con teclado, quien necesita buen contraste o quien pide menos movimiento. Lo reviso en esta misma página.",
        "It should work for people who use a keyboard, need good contrast or ask for less motion. I check it on this very page.",
      ),
      marks: [
        [2, 1.8, 6.2, 5],
        [21.2, 1.2, 43.2, 6.2],
        [79.3, 1.3, 8.2, 5.9],
        [88.4, 1.6, 9, 5.4],
        [56.4, 67.4, 18.6, 6.7],
        [75.2, 67.4, 18.6, 6.7],
      ],
      ordered: true,
      cases: [
        both("Sin fallas de Axe, en español y en inglés", "No Axe issues, in Spanish and English"),
        both("Se lee completa sin JavaScript ni 3D", "Fully readable without JavaScript or 3D"),
        both("Cabe en pantallas desde 320 px", "Fits screens from 320 px wide"),
      ],
      projectIds: ["portafolio"],
    },
    {
      id: "code",
      name: both("Calidad del código", "Code quality"),
      question: both("¿Se podrá cambiar mañana?", "Will it be easy to change tomorrow?"),
      text: both(
        "SonarQube lee el código y avisa si algo es frágil, está repetido o no tiene prueba. En la tienda, otra regla cuida las capas.",
        "SonarQube reads the code and warns if something is fragile, repeated or untested. In the store, another rule protects the layers.",
      ),
      marks: [[1.6, 10.8, 96.8, 81.2]],
      cases: [
        both("Calificación A en SonarQube", "Rated A on SonarQube"),
        both("100 % del código que me tocó, probado", "100% of the code I was given, tested"),
        both("Las capas no se pueden mezclar", "Layers can’t be mixed"),
      ],
      projectIds: ["xwiki", "cocina-compartida", "tienda"],
    },
  ],
};
