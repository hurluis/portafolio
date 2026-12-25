import type { ContactContent, ContactDetails } from "@/modules/contact";
import { both } from "@/shared/kernel/language";

export const contact: ContactDetails = {
  email: "luismiguelgiraldohurtado2.0@gmail.com",
  linkedin: "https://www.linkedin.com/in/luis-miguel-giraldo-hurtado",
  github: "https://github.com/hurluis",
};

export const contactContent: ContactContent = {
  title: both("Escríbeme", "Write to me"),
  lead: both(
    "Por el medio que prefieras. Me llega directo.",
    "Whichever way you prefer. It reaches me directly.",
  ),
  labels: {
    email: both("Correo", "Email"),
    emailAction: both("Escribirme un correo", "Send me an email"),
    linkedin: both("Mensajes y experiencia", "Messages and background"),
    github: both("El código de mis proyectos", "The code of my projects"),
    copyAddress: both("Copiar dirección", "Copy address"),
    copied: both("Copiado", "Copied"),
    notCopied: both(
      "No se pudo copiar. Selecciona el texto y cópialo.",
      "Couldn’t copy. Select the text and copy it.",
    ),
  },
  composer: {
    title: both("¿No sabes por dónde empezar?", "Not sure where to start?"),
    lead: both(
      "Marca lo que aplique y el correo se escribe solo. Lo puedes cambiar antes de enviarlo.",
      "Tick what applies and the email writes itself. You can edit it before sending.",
    ),
    purpose: both("Para qué me escribes", "What you’re writing about"),
    optional: both("opcional", "optional"),
    message: both("Tu mensaje", "Your message"),
    send: both("Enviar por correo", "Send by email"),
    copy: both("Copiar mensaje", "Copy message"),
    handwritten: both(
      "Cambiaste el texto a mano, así que las opciones ya no lo modifican.",
      "You edited the text yourself, so the options no longer change it.",
    ),
    paths: [
      {
        id: "business",
        label: both("Una página para mi negocio", "A website for my business"),
        subject: both("Quiero una página", "I need a website"),
        nameLabel: both("Nombre del negocio", "Business name"),
        kinds: {
          question: both("Qué tipo de página", "What kind of website"),
          options: [
            { id: "store", label: both("Tienda o catálogo", "Store or catalog") },
            { id: "company", label: both("Página de la empresa", "Company website") },
            {
              id: "product",
              label: both("Página para vender un producto", "Page to sell one product"),
            },
            { id: "custom", label: both("Aplicación a la medida", "Custom app") },
          ],
        },
        needs: {
          question: both("Qué debe tener", "What it should have"),
          options: [
            {
              id: "whatsapp",
              label: both("Pedidos por WhatsApp", "WhatsApp orders"),
              phrase: both("pedidos por WhatsApp", "WhatsApp orders"),
            },
            {
              id: "admin",
              label: both(
                "Panel para cambiar productos y precios",
                "Panel to update products and prices",
              ),
            },
            { id: "google", label: both("Aparecer en Google", "Showing up on Google") },
            {
              id: "languages",
              label: both("Español e inglés", "Spanish and English"),
              phrase: both("español e inglés", "Spanish and English"),
            },
            { id: "ads", label: both("Pauta en redes", "Social media ads") },
            { id: "video", label: both("Video del producto", "Product video") },
          ],
        },
        message: {
          opening: both(
            "Hola, Luis. Vi tu portafolio y quiero una página.",
            "Hi Luis, I saw your portfolio and I need a website.",
          ),
          openingWithName: both(
            "Hola, Luis. Vi tu portafolio y quiero una página para {name}.",
            "Hi Luis, I saw your portfolio and I need a website for {name}.",
          ),
          kind: both("Tipo: {kind}.", "Type: {kind}."),
          needs: both("Necesito: {needs}.", "It should have: {needs}."),
          closing: both("¿Cuándo podemos hablar?", "When can we talk?"),
        },
      },
      {
        id: "team",
        label: both("Alguien para mi equipo", "Someone for my team"),
        subject: both("Una vacante en mi equipo", "A place on my team"),
        nameLabel: both("Empresa", "Company"),
        kinds: {
          question: both("Qué tipo de vínculo", "What kind of role"),
          options: [
            { id: "remote-job", label: both("Empleo remoto", "Remote job") },
            {
              id: "local-job",
              label: both("Empleo en Medellín", "Job in Medellín"),
              phrase: both("empleo en Medellín", "job in Medellín"),
            },
            { id: "project", label: both("Proyecto por tiempo definido", "Fixed-term project") },
          ],
        },
        needs: {
          question: both("En qué frente", "Which area"),
          options: [
            { id: "front", label: both("Interfaz", "Front end") },
            { id: "back", label: both("Servidor y datos", "Back end and data") },
            { id: "testing", label: both("Automatización de pruebas", "Test automation") },
            { id: "mobile", label: both("Aplicación móvil", "Mobile app") },
            {
              id: "delivery",
              label: both("Integración y despliegue", "CI/CD"),
              phrase: both("integración y despliegue", "CI/CD"),
            },
          ],
        },
        message: {
          opening: both(
            "Hola, Luis. Vi tu portafolio y busco a alguien para mi equipo.",
            "Hi Luis, I saw your portfolio and I’m looking for someone for my team.",
          ),
          openingWithName: both(
            "Hola, Luis. Vi tu portafolio y busco a alguien para mi equipo en {name}.",
            "Hi Luis, I saw your portfolio and I’m looking for someone for my team at {name}.",
          ),
          kind: both("Vínculo: {kind}.", "Role: {kind}."),
          needs: both("Frente: {needs}.", "Area: {needs}."),
          closing: both("¿Cuándo podemos hablar?", "When can we talk?"),
        },
      },
    ],
  },
};
