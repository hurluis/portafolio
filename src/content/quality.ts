import type { ChecksContent, TallyContent } from "@/modules/quality";
import { both } from "@/shared/kernel/language";

/** Archivos con pruebas mías en el repositorio del equipo. */
const testFile = (path: string) =>
  `https://github.com/EritzSM/CocinaCompartida/blob/master/${path}`;
const API = "cocina-compartida-api/test";
const PAGE = "cocina-compartida";

/** Lo que probé en CocinaCompartida. Cada número sale de contar las pruebas que escribí y que pasan. */
export const tally: TallyContent = {
  title: both("¿Qué revisan 561 pruebas?", "What do 561 tests check?"),
  lead: both(
    "Las escribí para CocinaCompartida, una plataforma de recetas que hicimos entre cuatro. Cada ficha es una prueba: abre un tipo y se encienden las suyas.",
    "I wrote them for CocinaCompartida, a recipe platform four of us built. Each tile is one test: open a type and its tiles light up.",
  ),
  viewCode: both("Ver un archivo de pruebas", "See one of the test files"),
  counted: [
    {
      id: "interface",
      count: 388,
      name: both("Piezas de la pantalla", "Interface pieces"),
      tool: both("Jasmine y Karma", "Jasmine and Karma"),
      text: both(
        "Cada pieza sola, con un doble en lugar del servidor: el buscador, los formularios, los favoritos y las fotos.",
        "Each piece on its own, with a stand-in for the server: search, forms, favorites and photos.",
      ),
      cases: [
        both("Un formulario vacío no se puede enviar", "An empty form can’t be sent"),
        both(
          "El «me gusta» se ve al instante y luego se confirma",
          "A like shows right away, then gets confirmed",
        ),
        both(
          "Después de la última foto vuelve la primera",
          "After the last photo comes the first one again",
        ),
      ],
      code: testFile(`${PAGE}/src/app/__tests__/recipe-form.service.spec.ts`),
    },
    {
      id: "api",
      count: 45,
      name: "API",
      tool: both("Jest y Cypress", "Jest and Cypress"),
      text: both(
        "Le hablan al servidor sin pasar por la pantalla. Con el patrón Screenplay, cada una se lee como lo que haría una persona.",
        "They talk to the server without going through the screen. With the Screenplay pattern, each one reads like something a person would do.",
      ),
      cases: [
        both(
          "Crear, leer, cambiar y borrar una receta",
          "Create, read, change and delete a recipe",
        ),
        both("Una receta que no existe responde 404", "A recipe that doesn’t exist answers 404"),
        both("Sin sesión no se puede dar «me gusta»", "No session, no likes"),
      ],
      code: testFile(`${API}/API/ECC/recipe-crud-propiedad.e2e.spec.ts`),
    },
    {
      id: "regression",
      count: 31,
      name: both("Regresión", "Regression"),
      tool: both("Jest y Cypress", "Jest and Cypress"),
      text: both(
        "Se repiten con cada cambio, para que un arreglo no dañe otra cosa. Una de ellas descubrió que se podía cambiar el dueño de una receta, y dejé el hallazgo documentado.",
        "They run again after every change, so a fix doesn’t break something else. One of them found that a recipe’s owner could be changed, and I documented it.",
      ),
      cases: [
        both("Al recargar, el «me gusta» sigue ahí", "After a reload, the like is still there"),
        both("Los «me gusta» nunca bajan de cero", "Likes never drop below zero"),
        both(
          "Al quitar la categoría vuelven todas las recetas",
          "Clear the category and every recipe comes back",
        ),
      ],
      code: testFile(`${API}/regression/ECC/recipe-crud-propiedad.regression.spec.ts`),
    },
    {
      id: "security",
      count: 27,
      name: both("Seguridad", "Security"),
      tool: both("Jest y Cypress", "Jest and Cypress"),
      text: both(
        "Hacen lo que haría alguien con malas intenciones: meter código, inventar un permiso o tocar lo que no es suyo.",
        "They do what someone with bad intentions would: inject code, make up a token or touch what isn’t theirs.",
      ),
      cases: [
        both("El código en el buscador no se ejecuta", "Code in the search box doesn’t run"),
        both("Un permiso inventado no deja entrar", "A made-up token doesn’t get in"),
        both("Nadie edita la receta de otra persona", "Nobody edits someone else’s recipe"),
      ],
      code: testFile(`${API}/security/ECC/recipe-crud-propiedad.security.spec.ts`),
    },
    {
      id: "server",
      count: 21,
      name: both("Lógica del servidor", "Server logic"),
      tool: "Jest",
      text: both(
        "Las reglas que nadie ve: qué se puede buscar, qué se devuelve y quién puede borrar.",
        "The rules nobody sees: what can be searched, what comes back and who can delete.",
      ),
      cases: [
        both(
          "Al buscar «mexicana» solo salen las mexicanas",
          "Search “mexicana” and only Mexican recipes come up",
        ),
        both("Solo el dueño puede borrar su receta", "Only the owner can delete a recipe"),
        both(
          "Si la receta no existe, lo dice y no hace nada más",
          "If the recipe doesn’t exist, it says so and stops there",
        ),
      ],
      code: testFile("cocina-compartida-api/src/__tests__/categories-tags.spec.ts"),
    },
    {
      id: "end-to-end",
      count: 18,
      name: both("De principio a fin", "End to end"),
      tool: "Cypress",
      text: both(
        "Abren la página en un navegador y la usan como una persona.",
        "They open the site in a browser and use it like a person.",
      ),
      cases: [
        both("Tocar una tarjeta abre la receta", "Tapping a card opens the recipe"),
        both("Escoger «postres» deja solo postres", "Choosing “desserts” leaves only desserts"),
        both(
          "La receta muestra ingredientes, pasos y autor",
          "The recipe shows ingredients, steps and author",
        ),
      ],
      code: testFile(`${PAGE}/cypress/e2e/funcionalidades/04-categories.cy.ts`),
    },
    {
      id: "graded-by-ai",
      count: 18,
      name: both("Calificadas por una IA", "Graded by AI"),
      tool: both("DeepEval y Llama", "DeepEval and Llama"),
      text: both(
        "Un modelo lee el contenido y le pone nota: si es fiel, si viene al caso y si no ofende.",
        "A model reads the content and scores it: is it faithful, relevant and inoffensive.",
      ),
      cases: [
        both(
          "Los pasos usan los ingredientes de la receta",
          "The steps use the recipe’s ingredients",
        ),
        both("La descripción corresponde al nombre", "The description matches the name"),
        both("Nada de lo publicado es ofensivo", "Nothing published is offensive"),
      ],
      code: testFile("deepeval-tests/test_02_recipe_detail.py"),
    },
    {
      id: "performance",
      count: 7,
      name: both("Rendimiento", "Performance"),
      tool: "Jest",
      text: both(
        "Cuentan cuántas veces se consulta la base de datos. Una consulta de más hoy es una página lenta mañana.",
        "They count how many times the database is queried. One extra query today is a slow page tomorrow.",
      ),
      cases: [
        both("El listado sale en una sola consulta", "The list comes from a single query"),
        both("Crear una receta guarda una sola vez", "Creating a recipe saves only once"),
        both("El detalle llega completo de una vez", "The recipe arrives complete in one go"),
      ],
      code: testFile(`${API}/performance/ECC/explorar-recetas.performance.spec.ts`),
    },
    {
      id: "accessibility",
      count: 6,
      name: both("Accesibilidad", "Accessibility"),
      tool: both("Cypress y axe", "Cypress and axe"),
      text: both(
        "Recorren las pantallas y anotan lo que habría que corregir. Avisan, pero no detienen la publicación.",
        "They go through the screens and note what should be fixed. They warn, but they don’t block a release.",
      ),
      cases: [
        both("Compara cada pantalla con la norma WCAG 2.1", "Checks each screen against WCAG 2.1"),
        both("Mira si el filtro tiene su etiqueta", "Looks for a label on the filter"),
        both("Mira si el botón de «me gusta» dice qué hace", "Looks for a name on the like button"),
      ],
    },
  ],
  alsoTitle: both("Y lo que no entra en la cuenta", "And what the count leaves out"),
  also: [
    {
      id: "by-hand",
      count: 65,
      name: both("Casos diseñados a mano", "Cases designed by hand"),
      tool: both("Caja negra y caja blanca", "Black box and white box"),
      text: both(
        "Fue lo primero, antes de automatizar: 36 casos de lo que ve la persona y 29 caminos sacados de los diagramas del código.",
        "This came first, before automating: 36 cases of what people see and 29 paths taken from diagrams of the code.",
      ),
      cases: [
        both("Busca «Tacos» y solo salen tacos", "Search “Tacos” and only tacos come up"),
        both("Busca algo que no existe y lo dice", "Search for nothing real and it says so"),
        both("Un camino por cada decisión del código", "One path for every decision in the code"),
      ],
    },
    {
      id: "gherkin",
      count: 17,
      name: both("Escenarios en palabras", "Scenarios in plain words"),
      tool: both("Gherkin y Cucumber", "Gherkin and Cucumber"),
      text: both(
        "La primera versión de los escenarios de mis cinco funciones, en frases que entiende cualquiera del equipo. Un compañero las llevó después a Cucumber.",
        "The first version of the scenarios for my five features, in sentences anyone on the team can read. A teammate later took them to Cucumber.",
      ),
      cases: [
        both("Dado que el visitante no tiene sesión,", "Given a visitor with no session,"),
        both("cuando consulta las recetas,", "when they ask for the recipes,"),
        both("entonces la consulta se permite.", "then the request is allowed."),
      ],
    },
    {
      id: "postman",
      count: 19,
      name: both("Solicitudes a la API", "API requests"),
      tool: "Postman",
      text: both(
        "Una colección que cualquiera del equipo abre y corre, con 32 comprobaciones.",
        "A collection anyone on the team can open and run, with 32 checks.",
      ),
      cases: [
        both("Inicia sesión y guarda el permiso", "Logs in and keeps the token"),
        both(
          "Crea una receta, la cambia y la borra",
          "Creates a recipe, changes it and deletes it",
        ),
        both("Una búsqueda maliciosa no tumba nada", "A malicious search doesn’t break anything"),
      ],
    },
    {
      id: "stagehand",
      count: 6,
      name: both("Recorridos con IA", "AI walkthroughs"),
      tool: "Stagehand",
      text: both(
        "Le digo qué hacer en una frase y la IA encuentra el botón. Si la página cambia, la frase sigue sirviendo.",
        "I say what to do in one sentence and the AI finds the button. If the page changes, the sentence still works.",
      ),
      cases: [
        both(
          "Busca una receta y lee los resultados",
          "Searches for a recipe and reads the results",
        ),
        both("Filtra por categoría", "Filters by category"),
        both("Da «me gusta» y revisa los favoritos", "Likes a recipe and checks the favorites"),
      ],
      code: testFile(`${PAGE}/stagehand/tests/explore-search.e2e.ts`),
    },
    {
      id: "groq",
      count: 5,
      name: both("Respuestas revisadas por IA", "Answers reviewed by AI"),
      tool: both("Groq y Llama", "Groq and Llama"),
      text: both(
        "Un modelo lee lo que contesta la API en cada función, dice si cumple y explica por qué.",
        "A model reads what the API answers in each feature, says whether it passes and explains why.",
      ),
      cases: [
        both("Recibe la respuesta y un criterio", "It gets the answer and one criterion"),
        both("Da un veredicto y su razón", "It gives a verdict and a reason"),
        both("Todo queda en un reporte", "Everything goes into a report"),
      ],
    },
  ],
};

export const testRun = {
  count: tally.counted.reduce((sum, { count }) => sum + count, 0),
  captions: [
    {
      from: 0,
      to: 0.19,
      title: both("Cada ficha es una prueba mía", "Every domino is a test I wrote"),
      text: both(
        "Son 561, todas de CocinaCompartida. Un cambio en el código empuja la primera, y la que pasa empuja a la siguiente.",
        "All 561 are from CocinaCompartida. A change in the code pushes the first one, and each test that passes pushes the next.",
      ),
    },
    {
      from: 0.2,
      to: 0.46,
      title: both("Las rápidas van primero", "Fast ones go first"),
      text: both(
        "388 revisan la interfaz pieza por pieza, en medio segundo. Otras 79 corren en el navegador: pantallas, API, seguridad y accesibilidad.",
        "388 check the interface piece by piece, in half a second. Another 79 run in the browser: screens, API, security and accessibility.",
      ),
    },
    {
      from: 0.48,
      to: 0.71,
      title: both("Si una falla, todo se detiene", "If one fails, everything stops"),
      text: both(
        "El error se arregla aquí, antes de que lo vea alguien que usa la página.",
        "The bug gets fixed here, before anyone using the site sees it.",
      ),
    },
    {
      from: 0.73,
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
  title: both("Así se ve en una página real", "How it looks on a real site"),
  lead: both(
    "La tienda de un cliente, revisada por todos los lados. Cada revisión dice en qué proyectos la hice, y corren solas con cada cambio, en GitHub Actions o en Jenkins.",
    "A client’s store, checked from every side. Each check says which projects I did it in, and they run on their own with every change, on GitHub Actions or Jenkins.",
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
        both("Una búsqueda trae solo lo que corresponde", "A search returns only what matches"),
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
