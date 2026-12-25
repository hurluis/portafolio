import { contact } from "@/content/contact";
import { hero, posters, site } from "@/content/site";
import { html, Markup } from "@/shared/ui/html";

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  description: hero.lead.en,
  sameAs: [contact.linkedin, contact.github],
  affiliation: { "@type": "CollegeOrUniversity", name: "Universidad de Medellín" },
  address: { "@type": "PostalAddress", addressLocality: "Medellín", addressCountry: "CO" },
  ...(site.url && { url: site.url }),
};

/** Datos para buscadores y, cuando hay dirección final, la vista previa al compartir. */
export function renderHead(): Markup {
  // El JSON va sin escapar como HTML, así que `<` se cambia para que ningún texto cierre la etiqueta.
  const data = new Markup(JSON.stringify(person).replace(/</g, "\\u003c"));
  return html`<script type="application/ld+json">
      ${data}
    </script>
    ${
      site.url &&
      html`<link rel="canonical" href="${site.url}/" />
        <meta property="og:url" content="${site.url}/" />
        <meta property="og:image" content="${site.url}/${posters.wall.en}" />
        <meta name="twitter:card" content="summary_large_image" />`
    }`;
}
