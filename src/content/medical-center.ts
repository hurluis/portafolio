import type { Drawing, DrawingsContent, Piece } from "@/modules/systems";
import { both, type Text } from "@/shared/kernel/language";

type Place = Piece["at"];
const piece =
  (kind: Piece["kind"]) =>
  (id: string, at: Place, name: Text, detail?: Text): Piece =>
    detail === undefined ? { id, kind, at, name } : { id, kind, at, name, detail };

const frame = piece("frame");
const person = piece("person");
const focus = piece("focus");
const part = piece("part");
const outside = piece("outside");

const PATIENT = both("Paciente", "Patient");
const PROFESSIONAL = both("Profesional de salud", "Health professional");
const STAFF = both("Personal administrativo", "Admin staff");
const OLD_SYSTEM = both("Sistema viejo", "Old system");

const context: Drawing = {
  id: "plano-contexto",
  name: both("Quién lo usa", "Who uses it"),
  question: both("¿Con quién se conecta?", "What does it connect to?"),
  text: both(
    "Cuatro tipos de persona entran a la misma plataforma, y ella se entiende con seis sistemas que son de otros.",
    "Four kinds of people use one platform, and it talks to six systems that belong to someone else.",
  ),
  decisions: [
    both(
      "Cada persona ve solo lo suyo: quien cuida a alguien consulta a ese paciente y a nadie más.",
      "People only see what’s theirs: a caregiver can look up that patient and nobody else.",
    ),
    both(
      "Medicamentos y facturación ya existían y no se pueden apagar. La plataforma se adapta a ellos.",
      "Medicines and billing already existed and can’t be switched off. The platform adapts to them.",
    ),
    both(
      "La historia clínica viaja a otros hospitales en HL7 y FHIR, los formatos que ya usa el sector.",
      "Medical records reach other hospitals in HL7 and FHIR, the formats healthcare already uses.",
    ),
  ],
  technicalNote: both(
    "Para técnicos: nivel 1 del modelo C4, contexto.",
    "For engineers: C4 model level 1, system context.",
  ),
  height: 860,
  pieces: [
    person("patient", [0, 0, 235, 170], PATIENT, both("Pide y paga citas", "Books and pays")),
    person(
      "caregiver",
      [255, 0, 235, 170],
      both("Cuidador", "Caregiver"),
      both("Consulta a su familiar", "Follows a relative’s care"),
    ),
    person(
      "professional",
      [510, 0, 235, 170],
      PROFESSIONAL,
      both("Atiende y receta", "Treats and prescribes"),
    ),
    person("staff", [765, 0, 235, 170], STAFF, both("Citas y pagos", "Visits and payments")),
    focus(
      "platform",
      [0, 250, 1000, 150],
      both("Plataforma del centro médico", "Medical center platform"),
      both(
        "Citas, historia clínica, recetas, facturación y telemedicina",
        "Appointments, records, prescriptions, billing and telemedicine",
      ),
    ),
    frame("others", [0, 480, 1000, 380], both("Sistemas de otros", "Systems from others")),
    outside(
      "affiliation",
      [25, 540, 300, 135],
      both("Afiliación", "Affiliation"),
      both("¿El seguro está activo?", "Is the insurance active?"),
    ),
    outside(
      "payments",
      [350, 540, 300, 135],
      both("Pagos", "Payments"),
      both("Tarjeta y PSE", "Cards and bank transfer"),
    ),
    outside(
      "messages",
      [675, 540, 300, 135],
      both("Mensajes", "Messages"),
      both("Correo, SMS y WhatsApp", "Email, SMS and WhatsApp"),
    ),
    outside(
      "hospitals",
      [25, 700, 300, 135],
      both("Otros hospitales", "Other hospitals"),
      "HL7 / FHIR",
    ),
    outside("medicines", [350, 700, 300, 135], both("Medicamentos", "Medicines"), OLD_SYSTEM),
    outside("billing", [675, 700, 300, 135], both("Facturación", "Billing"), OLD_SYSTEM),
  ],
  arrows: [
    ["patient", "platform"],
    ["caregiver", "platform"],
    ["professional", "platform"],
    ["staff", "platform"],
    ["platform", "others"],
  ],
};

const ROW = [450, 542, 634, 726, 818, 910] as const;
const service = (id: string, row: number, name: Text) => part(id, [286, row, 258, 78], name);
const adapter = (id: string, row: number) =>
  focus(id, [584, row + 10, 166, 58], both("Adaptador", "Adapter"));
const external = (id: string, row: number, name: Text, detail?: Text) =>
  outside(id, [778, row, 222, 78], name, detail);

const inside: Drawing = {
  id: "plano-por-dentro",
  name: both("Qué hay por dentro", "What’s inside"),
  question: both("¿Quién hace cada cosa?", "Who does what?"),
  text: both(
    "Todo entra por una sola puerta, que lleva cada solicitud al servicio que la atiende. Son diez, y cada uno hace una sola cosa.",
    "Everything comes in through one door, which takes each request to the service that handles it. There are ten, and each one does a single job.",
  ),
  decisions: [
    both(
      "Si un servicio falla, el daño no se riega a los demás.",
      "If one service fails, the damage doesn’t spread to the others.",
    ),
    both(
      "Solo cinco servicios hablan con el mundo de afuera. Los otros cinco no dependen de nadie más.",
      "Only five services talk to the outside world. The other five don’t depend on anyone else.",
    ),
    both(
      "Un adaptador traduce lo que dicen los sistemas viejos, para que sus reglas no se metan en el código nuevo.",
      "An adapter translates what the old systems say, so their rules never leak into the new code.",
    ),
  ],
  technicalNote: both(
    "Para técnicos: nivel 2 del modelo C4, contenedores. Microservicios con una base de datos cada uno, eventos en Kafka y una capa anticorrupción frente a los dos sistemas heredados.",
    "For engineers: C4 model level 2, containers. Microservices with a database each, Kafka events and an anti-corruption layer in front of the two legacy systems.",
  ),
  height: 1250,
  pieces: [
    person("patient", [0, 0, 313, 80], PATIENT),
    person("professional", [343, 0, 314, 80], PROFESSIONAL),
    person("staff", [687, 0, 313, 80], STAFF),
    part("web", [0, 126, 313, 96], both("Página web", "Web app"), "React, Next.js"),
    part("mobile", [343, 126, 314, 96], both("App del celular", "Mobile app"), "React Native"),
    part("portal", [687, 126, 313, 96], both("Portal del personal", "Staff portal"), "React"),
    focus(
      "gateway",
      [0, 268, 1000, 84],
      both("La puerta de entrada", "The front door"),
      both(
        "API Gateway: revisa cada solicitud y la lleva a su servicio",
        "API gateway: checks every request and takes it to its service",
      ),
    ),
    frame(
      "services",
      [0, 398, 558, 612],
      both("Diez servicios, cada uno en su contenedor", "Ten services, each in its own container"),
    ),
    part("patients", [14, 450, 258, 92], both("Pacientes", "Patients")),
    part("appointments", [14, 561, 258, 92], both("Citas", "Appointments")),
    part("care", [14, 673, 258, 92], both("Atención médica", "Medical care")),
    part("chronic", [14, 784, 258, 92], both("Pacientes crónicos", "Chronic patients")),
    part("analytics", [14, 896, 258, 92], both("Analítica e IA", "Analytics and AI")),
    service("identity", ROW[0], both("Identidad", "Identity")),
    part("prescriptions", [286, ROW[1], 258, 78], both("Recetas", "Prescriptions")),
    part("invoicing", [286, ROW[2], 258, 170], both("Facturación", "Billing")),
    service("exchange", ROW[4], both("Interoperabilidad", "Interoperability")),
    service("notifications", ROW[5], both("Avisos", "Notifications")),
    adapter("medicines-adapter", ROW[1]),
    adapter("billing-adapter", ROW[2]),
    external("affiliation", ROW[0], both("Afiliación", "Affiliation")),
    external("medicines", ROW[1], both("Medicamentos", "Medicines"), OLD_SYSTEM),
    external("billing", ROW[2], both("Facturación", "Billing"), OLD_SYSTEM),
    external("payments", ROW[3], both("Pagos", "Payments")),
    external("hospitals", ROW[4], both("Hospitales", "Hospitals"), "HL7 / FHIR"),
    external("messages", ROW[5], both("Mensajes", "Messages")),
    frame("data", [0, 1070, 1000, 180], both("Datos y avisos", "Data and events")),
    part(
      "database",
      [16, 1124, 300, 110],
      "PostgreSQL",
      both("Una base por servicio", "One database per service"),
    ),
    part(
      "events",
      [350, 1124, 300, 110],
      "Kafka",
      both("Avisos entre servicios", "Service events"),
    ),
    part(
      "lake",
      [684, 1124, 300, 110],
      "Amazon S3",
      both("Historial para analizar", "History for analytics"),
    ),
  ],
  arrows: [
    ["patient", "web"],
    ["professional", "mobile"],
    ["staff", "portal"],
    ["web", "gateway"],
    ["mobile", "gateway"],
    ["portal", "gateway"],
    ["gateway", "services"],
    ["identity", "affiliation"],
    ["prescriptions", "medicines-adapter"],
    ["medicines-adapter", "medicines"],
    ["invoicing", "billing-adapter"],
    ["billing-adapter", "billing"],
    ["invoicing", "payments"],
    ["exchange", "hospitals"],
    ["notifications", "messages"],
    ["services", "data"],
  ],
};

const step = (id: string, top: number, name: Text, detail: Text) =>
  part(id, [25, top, 950, 88], name, detail);

const booking: Drawing = {
  id: "plano-cita",
  name: both("Qué pasa al pedir una cita", "What happens when someone books"),
  question: both("¿En qué orden trabaja?", "In what order does it work?"),
  text: both(
    "La persona solo espera lo indispensable. Lo demás ocurre después, sin hacerla esperar.",
    "People only wait for what can’t be skipped. The rest happens afterwards, without holding them up.",
  ),
  decisions: [
    both(
      "El cupo se guarda cinco minutos mientras la persona paga, para que nadie más lo tome.",
      "The slot is held for five minutes while the person pays, so nobody else can take it.",
    ),
    both(
      "Citas no manda recordatorios: avisa que hubo una cita, y a quien le interese la escucha.",
      "Appointments doesn’t send reminders: it announces the booking, and whoever cares listens.",
    ),
    both(
      "Si el envío de mensajes falla, la cita ya quedó hecha y el aviso sigue en fila.",
      "If messaging fails, the appointment is already booked and the notice stays in line.",
    ),
  ],
  technicalNote: both(
    "Para técnicos: diagrama dinámico del modelo C4. Bloqueo optimista del cupo y un evento de dominio, CitaAgendada, publicado en Kafka.",
    "For engineers: C4 dynamic diagram. Optimistic lock on the slot and a domain event, AppointmentBooked, published to Kafka.",
  ),
  height: 1100,
  pieces: [
    frame("now", [0, 0, 1000, 676], both("Mientras la persona espera", "While the person waits")),
    step(
      "choose",
      52,
      PATIENT,
      both("Busca especialidad, día y hora", "Looks for a specialty, a day and a time"),
    ),
    step(
      "check",
      174,
      both("Afiliación", "Affiliation"),
      both("Confirma que el seguro está activo", "Confirms the insurance is active"),
    ),
    step(
      "hold",
      296,
      both("Citas", "Appointments"),
      both("Guarda el cupo por cinco minutos", "Holds the slot for five minutes"),
    ),
    step(
      "pay",
      418,
      both("Facturación", "Billing"),
      both("Cobra el copago, si aplica", "Charges the copay, if there is one"),
    ),
    step(
      "confirm",
      540,
      both("Citas", "Appointments"),
      both("Confirma y entrega un número", "Confirms and gives a booking number"),
    ),
    frame(
      "later",
      [0, 740, 1000, 360],
      both("Después, sin hacerla esperar", "Later, without holding anyone up"),
    ),
    focus("event", [25, 794, 950, 96], "Kafka", both("«Cita agendada»", "“Appointment booked”")),
    part(
      "remind",
      [25, 950, 460, 126],
      both("Avisos", "Notifications"),
      both("Recuerda 48, 24 y 2 horas antes", "Reminders 48, 24 and 2 hours before"),
    ),
    part(
      "measure",
      [515, 950, 460, 126],
      both("Analítica", "Analytics"),
      both("Cuenta la cita en los reportes", "Counts the visit in the reports"),
    ),
  ],
  arrows: [
    ["choose", "check"],
    ["check", "hold"],
    ["hold", "pay"],
    ["pay", "confirm"],
    ["confirm", "event"],
    ["event", "remind"],
    ["event", "measure"],
  ],
};

/** Las dos zonas son iguales. Solo cambia el papel de la base de datos. */
const zone = (id: string, left: number, name: Text, databaseRole: Text): readonly Piece[] => [
  frame(id, [left, 232, 480, 590], name),
  part(
    `${id}-balancer`,
    [left + 22, 286, 436, 92],
    both("Balanceador", "Load balancer"),
    both("Reparte el trabajo", "Shares out the work"),
  ),
  frame(`${id}-private`, [left + 22, 424, 436, 376], both("Red privada", "Private network")),
  part(
    `${id}-services`,
    [left + 44, 474, 392, 84],
    both("Los diez servicios", "The ten services"),
    both("En contenedores Docker", "In Docker containers"),
  ),
  part(
    `${id}-adapters`,
    [left + 44, 578, 392, 84],
    both("Los dos adaptadores", "The two adapters"),
    both("Hacia los sistemas viejos", "To the old systems"),
  ),
  part(`${id}-database`, [left + 44, 694, 392, 84], "PostgreSQL", databaseRole),
];

const cloud: Drawing = {
  id: "plano-nube",
  name: both("Dónde corre", "Where it runs"),
  question: both("¿Y si algo se cae?", "What if something goes down?"),
  text: both(
    "En la nube de Amazon, repetido en dos centros de datos. Cada solicitud pasa por cuatro controles antes de llegar a un servicio.",
    "On Amazon’s cloud, repeated in two data centers. Every request goes through four checkpoints before it reaches a service.",
  ),
  decisions: [
    both(
      "Si un centro de datos falla, el otro sigue atendiendo con su propia copia.",
      "If one data center fails, the other keeps going with its own copy.",
    ),
    both(
      "Los servicios y los datos están en una red privada: desde internet nadie los toca directamente.",
      "Services and data live in a private network: nobody can reach them directly from the internet.",
    ),
    both(
      "Cada cambio se arma, se empaca y se publica solo, por el mismo camino.",
      "Every change is built, packaged and released automatically, along the same path.",
    ),
  ],
  technicalNote: both(
    "Para técnicos: diagrama de despliegue del modelo C4. Dos zonas de disponibilidad, subredes privadas, RDS en Multi-AZ y MSK compartido.",
    "For engineers: C4 deployment diagram. Two availability zones, private subnets, Multi-AZ RDS and a shared MSK cluster.",
  ),
  height: 1180,
  pieces: [
    part("cdn", [0, 0, 220, 130], "CloudFront", both("Entrega rápido", "Delivers fast")),
    part("firewall", [260, 0, 220, 130], "WAF", both("Frena ataques", "Stops attacks")),
    part("login", [520, 0, 220, 130], "Cognito", both("Sabe quién entra", "Knows who’s in")),
    focus("gateway", [780, 0, 220, 130], "API Gateway", both("Dirige", "Routes")),
    ...zone(
      "zone-a",
      0,
      both("Centro de datos 1", "Data center 1"),
      both("Base principal", "Main database"),
    ),
    ...zone(
      "zone-b",
      520,
      both("Centro de datos 2", "Data center 2"),
      both("Copia lista para entrar", "Copy, ready to step in"),
    ),
    part(
      "events",
      [0, 872, 480, 92],
      "Kafka (Amazon MSK)",
      both("Avisos entre servicios", "Events between services"),
    ),
    part(
      "lake",
      [520, 872, 480, 92],
      "Amazon S3",
      both("Historial para analizar", "History for analytics"),
    ),
    frame(
      "pipeline",
      [0, 1012, 1000, 168],
      both("CodePipeline: del código a la nube", "CodePipeline: from code to cloud"),
    ),
    part("commit", [22, 1066, 209, 92], "CodeCommit", both("Guarda", "Stores")),
    part("build", [271, 1066, 209, 92], "CodeBuild", both("Arma", "Builds")),
    part("registry", [520, 1066, 209, 92], "ECR", both("Empaca", "Packages")),
    part("deploy", [769, 1066, 209, 92], "CodeDeploy", both("Publica", "Releases")),
  ],
  arrows: [
    ["cdn", "firewall"],
    ["firewall", "login"],
    ["login", "gateway"],
    ["gateway", "zone-a"],
    ["gateway", "zone-b"],
    ["zone-a-balancer", "zone-a-private"],
    ["zone-b-balancer", "zone-b-private"],
    ["zone-a-database", "zone-b-database"],
    ["zone-a", "events"],
    ["zone-b", "lake"],
    ["commit", "build"],
    ["build", "registry"],
    ["registry", "deploy"],
  ],
};

/** Diseño académico hecho con Santiago González, redibujado a partir de los diagramas originales. */
export const medicalCenter: DrawingsContent & { readonly projectId: string; readonly see: Text } = {
  projectId: "centro-medico",
  see: both("Ver sus planos", "See its drawings"),
  title: both("Un sistema completo, en planos", "A whole system, on paper"),
  lead: both(
    "Diseñé con Santiago González la plataforma de un centro médico, para la materia de Arquitectura de Software. No se construyó: esto es lo que se decide antes de escribir código.",
    "With Santiago González, I designed a medical center’s platform for our Software Architecture course. It was never built: this is what gets decided before writing code.",
  ),
  legend: both(
    "Con borde punteado, lo que es de otros. En blanco, la pieza clave de cada dibujo.",
    "Dashed borders belong to others. White marks the key piece of each drawing.",
  ),
  drawings: [context, inside, booking, cloud],
};
