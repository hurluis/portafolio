// Este es el único archivo que se toca para actualizar el portafolio.
// Proyecto nuevo = un bloque más en "proyectos". Las habilidades y las materias se conectan solas por su id.
const _ = (es, en) => ({ es, en }), minuscula = (x) => x[0].toLowerCase() + x.slice(1);
const GH = 'https://github.com/', TIENDA = GH + 'hurluis/tienda-h-restrepo';

export const contacto = {
  linkedin: 'https://www.linkedin.com/in/luis-miguel-giraldo-hurtado', github: GH + 'hurluis',
  // Vacíos = no aparecen. Ejemplos: '573001234567', 'nombre@correo.com', 'hoja-de-vida.pdf'
  whatsapp: '', correo: '', hojaDeVida: '',
  // La dirección final, por ejemplo 'https://luisgiraldo.dev'. Con ella se activan la vista previa al compartir y los datos para Google.
  sitio: '',
};

export const textos = {
  titulo: _('Luis Miguel Giraldo Hurtado · Desarrollo web y automatización de pruebas', 'Luis Miguel Giraldo Hurtado · Web development and test automation'),
  menu: [['perfil', _('Perfil', 'Profile')], ['trabajo', _('Trabajo', 'Work')], ['arquitectura', _('Arquitectura', 'Architecture')], ['proyectos', _('Proyectos', 'Projects')], ['habilidades', _('Habilidades', 'Skills')], ['contacto', _('Contacto', 'Contact')]],
  abrirMenu: _('Menú', 'Menu'), saltar: _('Ir al contenido', 'Skip to content'), ampliar: _('Ver sitio', 'Visit site'), codigo: _('Ver código', 'View code'), pausar: _('Pausar', 'Pause'), seguir: _('Reproducir', 'Play'),

  portada: {
    nombre: 'Luis Miguel Giraldo Hurtado',
    frase: _('Desarrollo páginas y aplicaciones web completas, y automatizo las pruebas que las cuidan.', 'I build complete websites and web apps, and I automate the tests that look after them.'),
    negocio: _('Quiero una página', 'I need a website'), equipo: _('Quiero contratarte', 'I want to hire you'),
    muro: _('Escribe algo en el muro', 'Write something on the wall'), escribir: _('Escribir', 'Write'), ejemplo: _('Tu nombre', 'Your name'),
    discos: [_('1.400 discos', '1,400 discs'), _('Representan las más de 1.400 pruebas automáticas que revisan la tienda de un cliente antes de publicar cada cambio.', 'They stand for the more than 1,400 automated tests that check a client’s store before every change goes live.')],
  },

  perfil: {
    frase: _('Hago el trabajo completo: entiendo qué necesita el negocio, diseño, programo, pruebo y publico. También manejo una tienda en Shopify y su pauta, así que pienso en lo que pasa después de publicar.', 'I do the whole job: I find out what the business needs, then design, code, test and publish. I also run a Shopify store and its ads, so I think about what happens after launch.'),
    datos: [
      [_('Qué hago', 'What I do'), _('Desarrollo full stack y automatización de pruebas (QA)', 'Full-stack development and QA automation')],
      [_('Qué busco', 'What I’m looking for'), _('Hacer parte de un equipo de desarrollo, y proyectos web para negocios', 'A place on a development team, and web projects for businesses')],
      [_('Dónde', 'Where'), _('Medellín, Colombia', 'Medellín, Colombia')],
      [_('Estudio', 'Studies'), _('Ingeniería de Sistemas, Universidad de Medellín, 2023 a 2027', 'Systems Engineering, Universidad de Medellín, 2023 to 2027')],
      [_('Idiomas', 'Languages'), _('Español nativo. Inglés nivel B2, con la certificación en curso', 'Native Spanish. English at B2 level, certification in progress')],
    ],
    reciente: _('Último cambio en GitHub', 'Latest change on GitHub'), hojaDeVida: _('Descargar hoja de vida', 'Download résumé'),
  },

  tienda: {
    recorrido: _('Recorrido por la tienda en línea', 'A walk through the live store'),
    titulo: _('Tienda Jorge H. Restrepo', 'Jorge H. Restrepo store'),
    escena: [
      [0, 0.13, _('Tienda Jorge H. Restrepo', 'Jorge H. Restrepo store'), _('Equipos de impresión, fotocopiado y papelería en Medellín. Baja despacio: se abre, se desarma y se vuelve a armar.', 'Printing equipment and stationery in Medellín. Scroll slowly: it opens, comes apart and goes back together.')],
      [0.17, 0.29, _('Lo que ve el cliente', 'What the customer sees'), _('Busca un producto, mira el precio y pide por WhatsApp.', 'They search for a product, check the price and order on WhatsApp.')],
      [0.36, 0.48, _('La interfaz', 'The interface'), _('Cada pieza está pensada por separado: buscador, foto, precio y botón.', 'Every piece is designed on its own: search, photo, price and button.')],
      [0.5, 0.61, _('El código', 'The code'), _('El carrito arma el mensaje con los productos y el total. Este es un ejemplo simplificado.', 'The cart writes the message with the products and the total. This is a simplified example.')],
      [0.63, 0.74, _('Los datos', 'The data'), _('El dueño cambia productos, ofertas y fotos desde su panel, sin llamarme.', 'The owner updates products, deals and photos from an admin panel, without calling me.')],
      [0.76, 0.87, _('Las pruebas', 'The tests'), _('Más de 1.400 revisiones automáticas antes de publicar un cambio.', 'More than 1,400 automated checks before a change goes live.')],
      [0.93, 2, _('En el computador y en el celular', 'On desktop and on mobile'), _('Publicada con su propio dominio.', 'Live on its own domain.'), [_('Abrir jorgehrestrepo.com', 'Open jorgehrestrepo.com'), 'https://jorgehrestrepo.com']],
    ],
    detalle: [
      [_('Lo que necesitaba', 'What they needed'), _('Mostrar sus equipos con precios y ofertas al día, y recibir pedidos completos por WhatsApp.', 'To show their equipment with up-to-date prices and deals, and to get complete orders on WhatsApp.')],
      [_('Lo que hice', 'What I did'), _('Diseñé, programé y publiqué la tienda y el panel del dueño. Proyecto individual, de octubre a diciembre de 2026.', 'I designed, coded and published the store and the owner’s admin panel. Solo project, October to December 2026.')],
      [_('Cómo quedó', 'How it turned out'), _('Catálogo con variantes, ofertas con fecha, videos de producto y SEO local, en línea con dominio propio.', 'A catalog with variants, dated deals, product videos and local SEO, live on its own domain.')],
    ],
    decisionesTitulo: _('Cuatro de las 25 decisiones que dejé escritas', 'Four of the 25 decisions I wrote down'),
    decisiones: [
      [_('El precio lo calcula el servidor', 'The server works out the price'), _('Así nadie puede cambiar el valor de un pedido desde el navegador.', 'So nobody can change an order’s value from the browser.'), '0012-precio-en-servidor-y-pedido-registrado'],
      [_('Un solo programa con cuatro módulos', 'One program with four modules'), _('Catálogo, pedidos, cotizaciones y usuarios viven juntos. Separarlos costaría más de lo que ayuda.', 'Catalog, orders, quotes and users live together. Splitting them would cost more than it helps.'), '0003-clean-architecture-monolito-modular'],
      [_('Las capas no se pueden mezclar', 'Layers can’t be mixed'), _('Una regla automática revisa en cada cambio que las reglas del negocio no dependan de la pantalla ni de la base de datos.', 'An automatic rule checks on every change that business rules don’t depend on the screen or the database.'), '0004-reglas-de-dependencia-automaticas'],
      [_('El pedido sale completo por WhatsApp', 'The full order goes out on WhatsApp'), _('El mensaje va escrito con productos y total, y la tienda no guarda los pedidos.', 'The message is already written with products and total, and the store doesn’t keep the orders.'), '0019-pedidos-solo-por-whatsapp'],
    ],
    adr: TIENDA + '/blob/main/docs/adr/',
  },

  huella: {
    recorrido: _('Recorrido por el sitio en línea', 'A walk through the live website'),
    titulo: _('Huella Verde SAS', 'Huella Verde SAS'),
    escena: [
      [0, 0.15, _('No toda huella hace daño', 'Not every footprint does harm'), _('Baja y camina. Donde pisas, crece.', 'Scroll to walk. Where you step, things grow.')],
      [0.24, 0.46, _('Huella Verde SAS', 'Huella Verde SAS'), _('Una empresa de servicios sociales y ambientales que necesitaba explicar lo que hace.', 'A social and environmental services company that needed to explain what it does.')],
      [0.56, 0.76, _('Le hice su página', 'I built their website'), _('Con dominio propio y preparada para que Google la entienda.', 'With its own domain, and set up so Google understands it.')],
      [0.86, 2, _('Está en línea hoy', 'It’s live today'), _('Proyecto individual, de febrero a junio de 2026.', 'Solo project, February to June 2026.'), [_('Abrir huellaverde.co', 'Open huellaverde.co'), 'https://huellaverde.co']],
    ],
    detalle: [
      [_('Animación propia', 'My own animation engine'), _('La programé en JavaScript, sin librerías de animación. Todo se mueve desde un solo ciclo y se detiene si la persona pide menos movimiento.', 'I wrote it in JavaScript, with no animation library. Everything runs on a single frame loop and stops if the visitor asks for less motion.')],
      [_('Formulario protegido', 'A protected form'), _('Se envía sin recargar la página, con una trampa para robots y un límite de envíos.', 'It sends without reloading the page, with a bot trap and a sending limit.')],
      [_('Lista para buscadores', 'Ready for search engines'), _('Datos estructurados, mapa del sitio y vista previa al compartir el enlace.', 'Structured data, a sitemap and a preview when the link is shared.')],
      [_('Publicada con su dominio', 'Published on its domain'), _('Configuré el dominio, las redirecciones y el despliegue en Vercel.', 'I set up the domain, the redirects and the deployment on Vercel.')],
    ],
  },

  arquitectura: {
    titulo: _('Dos\u00a0problemas, dos\u00a0arquitecturas', 'Two\u00a0problems, two\u00a0architectures'),
    boton: { tienda: _('Papelería', 'Stationery store'), aseguradora: _('Aseguradora', 'Insurer') },
    piezas: { tienda: [_('Catálogo', 'Catalog'), _('Pedidos', 'Orders'), _('Cotizaciones', 'Quotes'), _('Usuarios', 'Users')], aseguradora: [_('Productos', 'Products'), _('Pólizas', 'Policies'), _('Cotizaciones', 'Quotes'), _('Clientes', 'Customers'), _('Siniestros', 'Claims'), _('Pagos', 'Payments'), _('Avisos', 'Alerts'), _('Fidelidad', 'Loyalty'), _('Identidad', 'Identity')] },
    dice: { tienda: _('Un solo programa con cuatro módulos ordenados por dentro. Con un catálogo pequeño y una sola persona a cargo, separarlos costaría más de lo que ayuda.', 'One program with four tidy modules inside. With a small catalog and one person in charge, splitting them would cost more than it helps.'), aseguradora: _('Nueve servicios separados que se avisan por Kafka. Así conviven con sistemas viejos que no se pueden reescribir. Es un diseño académico en equipo, no se construyó.', 'Nine separate services that notify each other through Kafka, so they can live alongside old systems that can’t be rewritten. It’s an academic team design and was never built.') },
    toca: _('Toca una pieza para dañarla y mira qué pasa', 'Tap a piece to break it and see what happens'),
    falla: { tienda: _('Falló {x} y se detuvo todo el programa: ese es el precio de vivir juntos. A cambio, hay una sola cosa que publicar y vigilar.', '{x} failed and the whole program stopped: that’s the price of living together. In return, there’s only one thing to deploy and watch.'), una: _('Falló {x} y los demás siguen. Sus mensajes hacen fila en Kafka y entran cuando vuelve.', '{x} failed and the rest keep going. Its messages queue in Kafka and get in when it’s back.'), varias: _('Fallaron {n} servicios y los demás siguen. Los mensajes hacen fila en Kafka y entran cuando vuelven.', '{n} services failed and the rest keep going. Messages queue in Kafka and get in when they’re back.') },
    planosTitulo: _('Los planos', 'The blueprints'),
    // Cada plano: nombre, qué es, y sus niveles de arriba hacia abajo.
    planos: [
      [_('Tienda', 'Store'), _('Construido y en línea. Las dependencias solo apuntan hacia el dominio.', 'Built and live. Dependencies only point towards the domain.'), [
        [_('Entrada', 'Entry'), [_('Tienda para clientes', 'Customer store'), _('Panel del dueño', 'Owner’s panel')]],
        [_('Módulos', 'Modules'), [_('Catálogo', 'Catalog'), _('Pedidos', 'Orders'), _('Cotizaciones', 'Quotes'), _('Usuarios', 'Users')]],
        [_('Dentro de cada uno', 'Inside each one'), [_('Presentación', 'Presentation'), _('Casos de uso', 'Use cases'), _('Dominio', 'Domain'), _('Adaptadores', 'Adapters')]],
        [_('Afuera', 'Outside'), ['PostgreSQL', 'WhatsApp', 'Vercel']]]],
      [_('Aseguradora: contexto', 'Insurer: context'), _('Diseño académico con Santiago González. Primer nivel del modelo C4: quién la usa y con qué se conecta.', 'Academic design with Santiago González. First level of the C4 model: who uses it and what it connects to.'), [
        [_('Personas', 'People'), [_('Cliente web', 'Web customer'), _('Cliente móvil', 'Mobile customer'), _('Asesor comercial', 'Sales advisor'), _('Personal interno', 'Back-office staff')]],
        [_('Sistema', 'System'), [_('Plataforma de seguros', 'Insurance platform')]],
        [_('Sistemas de otros', 'Third-party systems'), [_('Pagos', 'Payments'), _('Notificaciones', 'Notifications'), _('Riesgo', 'Risk'), _('Autenticación', 'Authentication'), _('Datos', 'Data')]],
        [_('Sistemas viejos', 'Legacy systems'), [_('Motor de precios y reglas', 'Pricing and rules engine'), _('Programa de puntos', 'Loyalty programme')]]]],
      [_('Aseguradora: contenedores', 'Insurer: containers'), _('El mismo diseño, un nivel más adentro: qué piezas se publican por separado.', 'The same design, one level in: which pieces are deployed separately.'), [
        [_('Canales', 'Channels'), [_('Web en Next.js', 'Next.js web app'), _('App en Flutter', 'Flutter app'), _('Portal en Angular', 'Angular portal')]],
        [_('Entrada', 'Entry'), [_('Puerta de enlace, Kong', 'API gateway, Kong')]],
        [_('Servicios', 'Services'), [_('Productos', 'Products'), _('Pólizas', 'Policies'), _('Cotizaciones', 'Quotes'), _('Clientes', 'Customers'), _('Siniestros', 'Claims'), _('Pagos', 'Payments'), _('Avisos', 'Alerts'), _('Fidelidad', 'Loyalty'), _('Identidad', 'Identity')]],
        [_('Mensajes', 'Messages'), ['Apache Kafka']]]],
      [_('Itinerario móvil', 'Mobile trip planner'), _('Construido en trío. Guarda primero en el teléfono y sincroniza cuando hay señal.', 'Built by a team of three. It saves on the phone first and syncs when there’s signal.'), [
        [_('Teléfono', 'Phone'), [_('Pantallas en Flutter', 'Flutter screens')]],
        [_('Reglas', 'Rules'), [_('Actividades', 'Activities'), _('Horarios', 'Schedules'), _('Presupuesto', 'Budget'), _('Tres roles', 'Three roles')]],
        [_('Guardado local', 'Local storage'), ['Drift / SQLite']],
        [_('Nube', 'Cloud'), [_('Firestore con transacciones', 'Firestore with transactions'), _('Catálogo por HTTP', 'HTTP catalog')]]]],
    ],
  },

  proyectos: {
    titulo: _('Todos los proyectos', 'All projects'),
    estados: { vivo: _('En línea', 'Live'), codigo: _('Código público', 'Public code'), papel: _('Diseño o ejercicio, sin publicar', 'Design or exercise, not published') },
    filtros: [['todo', _('Todos', 'All')], ['web', _('Web', 'Web')], ['movil', _('Móvil', 'Mobile')], ['pruebas', _('Pruebas', 'Testing')], ['infra', _('Infraestructura', 'Infrastructure')], ['datos', _('Datos', 'Data')], ['diseno', _('Diseño y requisitos', 'Design and requirements')]],
    parte: _('Mi parte', 'My part'), equipo: _('Equipo', 'Team'), individual: _('Individual', 'Solo'),
    video: _('Video de LandingForge, 1 min 44 s', 'LandingForge video, 1 min 44 s'), reproducir: _('Ver el video', 'Play the video'),
    creditos: 'Música: «Lifelike» de Alexi Action, CC BY 3.0. Efecto: «Deal» de egomassive, CC BY 3.0. Voz: Gemini TTS.',
  },

  proceso: {
    titulo: _('Cómo trabajo', 'How I work'),
    pasos: [
      [_('Diseño', 'Design'), _('Primero entiendo el problema y dibujo la solución. En la tienda dejé 25 decisiones escritas.', 'I understand the problem first and draw the solution. For the store I wrote down 25 decisions.')],
      [_('Código', 'Code'), _('Capas claras, para que el proyecto pueda crecer sin reescribirse.', 'Clear layers, so the project can grow without a rewrite.')],
      [_('Pruebas', 'Tests'), _('Se escriben junto con cada función: unitarias, de integración y recorridos completos.', 'Written alongside each feature: unit, integration and end-to-end.')],
      [_('Integración', 'Integration'), _('Cada cambio se revisa solo en GitHub Actions o Jenkins antes de unirse.', 'Every change is checked automatically in GitHub Actions or Jenkins before it’s merged.')],
      [_('Producción', 'Production'), _('Lo publico y compruebo que le sirva a quien lo usa.', 'I ship it and check that it works for the people who use it.')],
    ],
  },

  habilidades: {
    titulo: _('Habilidades y dónde las usé', 'Skills and where I used them'),
    grupos: [
      [_('Web y móvil', 'Web and mobile'), ['TypeScript', 'React', 'Next.js', 'Angular', 'NestJS', 'JavaScript', 'HTML y CSS', 'Flutter', 'Python', 'FastAPI']],
      [_('Pruebas y calidad', 'Testing and quality'), ['Playwright', 'Cypress', 'Vitest', 'JUnit', 'Cucumber', 'Stagehand', 'SonarQube']],
      [_('Infraestructura', 'Infrastructure'), ['Docker', 'Kubernetes', 'Jenkins', 'GitHub Actions', 'Prometheus y Grafana', 'Vercel', 'AWS']],
      [_('Bases de datos', 'Databases'), ['PostgreSQL', 'Supabase', 'MySQL', 'Oracle', 'Firebase']],
      [_('Arquitectura', 'Architecture'), ['Clean Architecture', 'Modelo C4', 'ArchiMate', 'Kafka', 'Requisitos']],
      [_('Inteligencia artificial y datos', 'AI and data'), ['Gemini', 'Pruebas con IA', 'scikit-learn']],
      [_('Comercio y pauta', 'Commerce and ads'), ['Shopify', 'Meta Ads', 'TikTok Ads', 'Google Ads', 'Edición de video', 'SEO']],
    ],
    en: { 'HTML y CSS': 'HTML and CSS', 'Prometheus y Grafana': 'Prometheus and Grafana', 'Modelo C4': 'C4 model', Requisitos: 'Requirements', 'Pruebas con IA': 'AI-assisted testing', 'Edición de video': 'Video editing' },
  },

  comercio: {
    titulo: _('También vendo en línea', 'I also sell online'),
    texto: _('Desde enero de 2026 tengo mi propia tienda en Shopify. Escojo los productos, armo las páginas, grabo y edito los videos, y manejo la pauta en Meta, TikTok y Google.', 'Since January 2026 I’ve run my own Shopify store. I pick the products, build the pages, shoot and edit the videos, and manage the ads on Meta, TikTok and Google.'),
    cifra: _('171 pedidos en un solo día', '171 orders in a single day'), pie: _('Pedidos por hora ese día, tomado del panel de Shopify.', 'Orders per hour that day, from the Shopify dashboard.'),
    hago: [[_('Tienda', 'Store'), _('Shopify, dropshipping y páginas de producto', 'Shopify, dropshipping and product pages')], [_('Pauta', 'Ads'), 'Meta Ads, TikTok Ads, Google Ads'], [_('Contenido', 'Content'), _('Guion, grabación y edición de video', 'Scripting, shooting and video editing')]],
  },

  formacion: {
    titulo: _('Lo que estudié, con su prueba', 'What I studied, and the proof'),
    texto: _('Ingeniería de Sistemas en la Universidad de Medellín. Estas son las materias que terminaron en un proyecto.', 'Systems Engineering at Universidad de Medellín. These are the courses that ended in a project.'),
    materias: [
      [_('Desarrollo de Aplicaciones Web', 'Web Application Development'), ['tienda', 'huella']], [_('Arquitectura de Software', 'Software Architecture'), ['tienda', 'aseguradora', 'educativa']],
      [_('Validación y Verificación de Software', 'Software Verification and Validation'), ['xwiki', 'cocina']], [_('Aplicaciones Móviles', 'Mobile Applications'), ['itinerario']],
      [_('Proyecto de Ingeniería II', 'Engineering Project II'), ['landingforge']], [_('Análisis Predictivo de Datos', 'Predictive Data Analysis'), ['pronostico']],
      [_('Ingeniería de Requisitos', 'Requirements Engineering'), ['saint']], [_('Emprendimiento e Innovación', 'Entrepreneurship and Innovation'), ['traza']],
    ],
    ademas: [[_('Hecho', 'Done'), _('Curso básico de ciberseguridad', 'Basic cybersecurity course')], [_('En curso', 'In progress'), _('Certificación de inglés B2', 'B2 English certification')], [_('Lo que sigue', 'Next'), _('Ciberseguridad, infraestructura tecnológica y gestión de proyectos', 'Cybersecurity, IT infrastructure and project management')]],
  },

  contacto: {
    titulo: _('Cuéntame qué necesitas', 'Tell me what you need'), texto: _('Marca lo que aplique y el mensaje se escribe solo. Lo puedes cambiar antes de enviarlo.', 'Tick what applies and the message writes itself. You can edit it before sending.'),
    caminos: { negocio: _('Una página para mi negocio', 'A website for my business'), equipo: _('Alguien para mi equipo', 'Someone for my team') }, quien: { negocio: _('Nombre del negocio', 'Business name'), equipo: _('Empresa', 'Company') }, opcional: _('opcional', 'optional'),
    negocio: { una: _('Qué tipo de página', 'What kind of website'), unas: [_('Tienda o catálogo', 'Store or catalog'), _('Página de la empresa', 'Company website'), _('Página para vender un producto', 'Page to sell one product'), _('Aplicación a la medida', 'Custom app')], varias: _('Qué debe tener', 'What it should have'), opciones: [_('Pedidos por WhatsApp', 'WhatsApp orders'), _('Panel para cambiar productos y precios', 'Panel to update products and prices'), _('Aparecer en Google', 'Showing up on Google'), _('Español e inglés', 'Spanish and English'), _('Pauta en redes', 'Social media ads'), _('Video del producto', 'Product video')] },
    equipo: { una: _('Qué tipo de vínculo', 'What kind of role'), unas: [_('Práctica', 'Internship'), _('Empleo', 'Job'), _('Proyecto por tiempo definido', 'Fixed-term project')], varias: _('En qué frente', 'Which area'), opciones: [_('Interfaz', 'Front end'), _('Servidor y datos', 'Back end and data'), _('Automatización de pruebas', 'Test automation'), _('Aplicación móvil', 'Mobile app'), _('Integración y despliegue', 'CI/CD')] },
    mensaje: _('Tu mensaje', 'Your message'), copiar: _('Copiar mensaje', 'Copy message'), aMano: _('Cambiaste el texto a mano, así que las opciones ya no lo modifican.', 'You edited the text yourself, so the options no longer change it.'), copiado: _('Copiado. Pégalo en el chat.', 'Copied. Paste it in the chat.'), noCopiado: _('No se pudo copiar. Selecciona el texto y cópialo.', 'Couldn’t copy. Select the text and copy it.'), linkedin: _('Escribirme por LinkedIn', 'Message me on LinkedIn'), whatsapp: _('Enviar por WhatsApp', 'Send on WhatsApp'), correo: _('Enviar por correo', 'Send by email'),
    arma: {
      negocio: _((q, u, v) => `Hola, Luis. Vi tu portafolio y quiero una página${q ? ` para ${q}` : ''}.${u ? ` Tipo: ${minuscula(u)}.` : ''}${v ? ` Necesito: ${minuscula(v)}.` : ''} ¿Cuándo podemos hablar?`, (q, u, v) => `Hi Luis, I saw your portfolio and I need a website${q ? ` for ${q}` : ''}.${u ? ` Type: ${minuscula(u)}.` : ''}${v ? ` It should have: ${v}.` : ''} When can we talk?`),
      equipo: _((q, u, v) => `Hola, Luis. Vi tu portafolio y busco a alguien para mi equipo${q ? ` en ${q}` : ''}.${u ? ` Vínculo: ${minuscula(u)}.` : ''}${v ? ` Frente: ${minuscula(v)}.` : ''} ¿Cuándo podemos hablar?`, (q, u, v) => `Hi Luis, I saw your portfolio and I’m looking for someone for my team${q ? ` at ${q}` : ''}.${u ? ` Role: ${minuscula(u)}.` : ''}${v ? ` Area: ${v}.` : ''} When can we talk?`),
    },
  },
  cierre: { muro: _('GRACIAS', 'THANKS'), hola: _(['HOLA', 'SOY LUIS', '1.400'], ['HELLO', 'I AM LUIS', '1,400']), arriba: _('Volver al inicio', 'Back to top') },
};

const EQ = { santiago: 'Santiago González', andres: 'Andrés Mendoza', eritz: 'Eritz Sanchez', emmanuel: 'Emmanuel Calad', juliana: 'Juliana Herrera' };
// estado: vivo | codigo | papel. fecha: solo cuando se conoce. "usa" enciende las habilidades de arriba.
export const proyectos = [
  { id: 'tienda', nombre: _('Tienda Jorge H. Restrepo', 'Jorge H. Restrepo store'), estado: 'vivo', fecha: _('oct a dic 2026', 'Oct to Dec 2026'), tipo: ['web', 'pruebas'],
    que: _('Tienda en línea con pedidos por WhatsApp y panel para el dueño.', 'Online store with WhatsApp orders and an admin panel for the owner.'),
    parte: _('Todo el proyecto: diseño, código, base de datos, más de 1.400 pruebas, integración continua y publicación.', 'The whole project: design, code, database, more than 1,400 tests, continuous integration and launch.'),
    usa: ['Next.js', 'React', 'TypeScript', 'PostgreSQL', 'Supabase', 'Vitest', 'Playwright', 'GitHub Actions', 'Vercel', 'Clean Architecture', 'SEO'], enlaces: [['sitio', 'https://jorgehrestrepo.com'], ['codigo', TIENDA]] },
  { id: 'huella', nombre: 'Huella Verde SAS', estado: 'vivo', fecha: _('feb a jun 2026', 'Feb to Jun 2026'), tipo: ['web'],
    que: _('Sitio de una empresa de servicios sociales y ambientales.', 'Website for a social and environmental services company.'),
    parte: _('Todo el sitio: páginas, motor de animación, formulario, datos estructurados, dominio y publicación.', 'The whole site: pages, animation engine, form, structured data, domain and launch.'),
    usa: ['HTML y CSS', 'JavaScript', 'SEO', 'Vercel'], enlaces: [['sitio', 'https://huellaverde.co'], ['codigo', GH + 'hurluis/Proyecto_HuellaVerde']] },
  { id: 'landingforge', nombre: 'LandingForge', estado: 'codigo', fecha: _('ago a sep 2026', 'Aug to Sep 2026'), tipo: ['web', 'datos'], equipo: [EQ.santiago],
    que: _('De la foto de un producto a su página de venta, con inteligencia artificial. Los pagos están simulados.', 'From a product photo to its sales page, with AI. Payments are simulated.'),
    parte: _('La plataforma inicial (asistente, campañas y capas de datos, IA y sesión) y la página actual en dos idiomas. Santiago hizo el panel de administración, PostgreSQL y la accesibilidad.', 'The initial platform (assistant, campaigns, and the data, AI and session layers) and the current site in two languages. Santiago built the admin panel, PostgreSQL and accessibility.'),
    usa: ['Next.js', 'React', 'TypeScript', 'Gemini'], enlaces: [['codigo', GH + 'hurluis/landingforge']] },
  { id: 'xwiki', nombre: _('Verificación de XWiki', 'XWiki verification'), estado: 'codigo', fecha: _('jun 2026', 'Jun 2026'), tipo: ['pruebas', 'infra'], equipo: [EQ.emmanuel, EQ.eritz],
    que: _('Pruebas sobre la API de una plataforma libre en Java, en una copia del proyecto.', 'Tests for the API of an open-source Java platform, on a fork of the project.'),
    parte: _('La gestión de objetos: pruebas unitarias desde una tabla de caminos, escenarios BDD, pruebas de extremo a extremo, análisis en SonarQube y pipeline en Jenkins.', 'Object management: unit tests from a path table, BDD scenarios, end-to-end tests, SonarQube analysis and a Jenkins pipeline.'),
    usa: ['JUnit', 'Cucumber', 'Cypress', 'Playwright', 'SonarQube', 'Jenkins', 'Pruebas con IA'], enlaces: [['codigo', GH + 'emmanuelcalad0615/xwiki-platform/tree/master/tests/vyv-objects']] },
  { id: 'cocina', nombre: 'CocinaCompartida', estado: 'codigo', fecha: _('mar a may 2026', 'Mar to May 2026'), tipo: ['web', 'pruebas'], equipo: [EQ.eritz, EQ.emmanuel],
    que: _('Plataforma para compartir recetas, con perfiles y comentarios.', 'Recipe-sharing platform with profiles and comments.'),
    parte: _('La calidad: pruebas unitarias de ambos lados, escenarios en Gherkin, pruebas de API, regresión y rendimiento, y recorridos guiados por IA. También ajusté Docker Compose.', 'Quality: unit tests on both sides, Gherkin scenarios, API, regression and performance tests, and AI-guided journeys. I also adjusted Docker Compose.'),
    usa: ['Angular', 'NestJS', 'TypeScript', 'PostgreSQL', 'Docker', 'Cypress', 'Cucumber', 'Stagehand', 'SonarQube', 'Pruebas con IA'], enlaces: [['codigo', GH + 'EritzSM/CocinaCompartida']] },
  { id: 'itinerario', nombre: _('Itinerario colaborativo', 'Collaborative trip planner'), estado: 'codigo', fecha: _('nov 2026', 'Nov 2026'), tipo: ['movil'], equipo: [EQ.andres, EQ.santiago],
    que: _('App móvil para planear un viaje en grupo sin pasarse del presupuesto.', 'Mobile app to plan a group trip without going over budget.'),
    parte: _('Los modelos y reglas de base, el catálogo por HTTP, el guardado local y la sincronización con reglas por rol.', 'The base models and rules, the HTTP catalog, local storage, and sync with role-based rules.'),
    usa: ['Flutter', 'Firebase'], enlaces: [['codigo', GH + 'andresmendoza59/veterinaria-flutter']] },
  { id: 'boleta', nombre: 'Mi Boleta', estado: 'codigo', fecha: _('may 2026', 'May 2026'), tipo: ['web'],
    que: _('Gestor de boletas de rifas y sorteos, con búsqueda y panel de próximos sorteos.', 'Raffle ticket manager with search and a dashboard of upcoming draws.'),
    parte: _('Toda la interfaz, organizada por capas sobre una API REST.', 'The whole front end, organized in layers on top of a REST API.'),
    usa: ['Next.js', 'React', 'TypeScript', 'Vitest', 'Clean Architecture'], enlaces: [['codigo', GH + 'hurluis/mi-boleta-web']] },
  { id: 'reservas', nombre: _('Reservas de alojamiento', 'Accommodation bookings'), estado: 'codigo', fecha: _('abr a nov 2025', 'Apr to Nov 2025'), tipo: ['web', 'infra'], equipo: [EQ.juliana, EQ.eritz],
    que: _('Aplicación de reservas desplegada en Kubernetes.', 'Booking app deployed on Kubernetes.'),
    parte: _('El servidor, el flujo de reservas, las imágenes de Docker y el monitoreo.', 'The back end, the booking flow, the Docker images and the monitoring.'),
    usa: ['Python', 'FastAPI', 'Docker', 'Kubernetes', 'Prometheus y Grafana'], enlaces: [['codigo', GH + 'JULILYHERRERA/AIRBNB_GESTION']] },
  { id: 'petclinic', nombre: 'Spring PetClinic', estado: 'codigo', tipo: ['infra'],
    que: _('Práctica de entrega continua sobre la app de ejemplo de Spring.', 'Continuous delivery practice on Spring’s sample app.'),
    parte: _('El Dockerfile y el Jenkinsfile que construyen y publican la imagen.', 'The Dockerfile and the Jenkinsfile that build and publish the image.'),
    usa: ['Docker', 'Jenkins'], enlaces: [['codigo', GH + 'hurluis/spring-petclinic']] },
  { id: 'aseguradora', nombre: 'Aseguradora Medellín', estado: 'papel', fecha: _('nov 2025', 'Nov 2025'), tipo: ['diseno'], equipo: [EQ.santiago],
    que: _('Arquitectura de una plataforma de seguros, documentada con el modelo C4. No se construyó.', 'Architecture for an insurance platform, documented with the C4 model. It was never built.'),
    parte: _('En pareja: contexto, contenedores, componentes y despliegue, con microservicios, eventos y convivencia con sistemas viejos.', 'As a pair: context, containers, components and deployment, with microservices, events and legacy systems.'),
    usa: ['Modelo C4', 'Kafka', 'AWS'], enlaces: [] },
  { id: 'educativa', nombre: _('Plataforma educativa', 'Education platform'), estado: 'papel', fecha: _('oct 2025', 'Oct 2025'), tipo: ['diseno'],
    que: _('Arquitectura empresarial de una plataforma de cursos, en cuatro vistas.', 'Enterprise architecture for a course platform, in four views.'),
    parte: _('Vistas de negocio, de aplicaciones y datos, de tecnología y la consolidada. Ejercicio académico.', 'Business, applications and data, technology, and consolidated views. Academic exercise.'),
    usa: ['ArchiMate'], enlaces: [] },
  { id: 'saint', nombre: 'SAINT', estado: 'papel', tipo: ['diseno'], equipo: [],
    que: _('Portal para hacer los trámites de una parroquia sin ir al despacho.', 'Portal to handle a parish’s paperwork without visiting the office.'),
    parte: _('En equipo: diagnóstico, 30 requisitos funcionales, historias de usuario y prototipo de la interfaz, sin servidor.', 'As a team: diagnosis, 30 functional requirements, user stories and an interface prototype, with no back end.'),
    usa: ['Requisitos'], enlaces: [] },
  { id: 'traza', nombre: 'TRAZA', estado: 'papel', fecha: _('2026', '2026'), tipo: ['diseno', 'movil'], equipo: [EQ.emmanuel, EQ.andres, _('un compañero más', 'one more teammate')],
    que: _('Plan de una app para corredores en Colombia. No se desarrolló.', 'Plan for a running app in Colombia. It wasn’t developed.'),
    parte: _('Desarrollo y pruebas. El equipo dejó 22 historias, 112 puntos y 4 sprints planeados, además de las finanzas del primer año.', 'Development and testing. The team planned 22 stories, 112 points and 4 sprints, plus first-year finances.'),
    usa: ['Requisitos'], enlaces: [] },
  { id: 'pronostico', nombre: _('Pronóstico de ventas', 'Sales forecast'), estado: 'papel', tipo: ['datos'], equipo: [],
    que: _('Estima las ventas diarias de una tienda con su historial.', 'Estimates a store’s daily sales from its history.'),
    parte: _('En equipo. El modelo se equivoca unas cinco veces menos que repetir el dato del día anterior.', 'As a team. The model’s error is about five times smaller than repeating the previous day’s figure.'),
    usa: ['Python', 'scikit-learn'], enlaces: [] },
  { id: 'estudiantes', nombre: _('Gestor de estudiantes', 'Student manager'), estado: 'papel', tipo: ['web', 'infra'],
    que: _('Laboratorio con API, interfaz y base de datos en contenedores.', 'Lab with an API, an interface and a database in containers.'),
    parte: _('El montaje de los tres servicios con Docker.', 'Setting up the three services with Docker.'), usa: ['Angular', 'MySQL', 'Docker'], enlaces: [] },
  { id: 'emojis', nombre: 'Emojis Cocktail', estado: 'papel', tipo: ['diseno', 'movil'],
    que: _('Cómo se vería pedir en una app propia. Concepto mío, no encargado.', 'What ordering in their own app could look like. My own concept, not commissioned.'),
    parte: _('Diseño de 14 pantallas.', 'Design of 14 screens.'), usa: [], enlaces: [] },
  { id: 'shopify', nombre: _('Tienda propia en Shopify', 'My own Shopify store'), estado: 'papel', fecha: _('desde ene 2026', 'since Jan 2026'), tipo: ['web'], oculto: true, que: _('', ''), parte: _('', ''), usa: ['Shopify', 'Meta Ads', 'TikTok Ads', 'Google Ads', 'Edición de video'], enlaces: [] },
];
