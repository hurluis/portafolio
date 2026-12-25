import { describe, expect, it } from "vitest";

import { both } from "@/shared/kernel/language";

import { emailLink } from "./channels";
import { EMPTY_DRAFT, isHandwritten, refreshDraft } from "./draft";
import { composeInquiry, type InquiryMessage } from "./inquiry";

const message: InquiryMessage = {
  opening: both("Quiero una página.", "I need a website."),
  openingWithName: both("Quiero una página para {name}.", "I need a website for {name}."),
  kind: both("Tipo: {kind}.", "Type: {kind}."),
  needs: both("Necesito: {needs}.", "It should have: {needs}."),
  closing: both("¿Cuándo hablamos?", "When can we talk?"),
};
const store = { id: "store", label: both("Tienda", "Store") };
const google = { id: "google", label: both("Aparecer en Google", "Showing up on Google") };
const languages = {
  id: "languages",
  label: both("Español e inglés", "Spanish and English"),
  phrase: both("español e inglés", "Spanish and English"),
};

describe("composeInquiry", () => {
  it("solo menciona lo que la persona marcó", () => {
    const empty = { name: "  ", kind: null, needs: [] };
    expect(composeInquiry(empty, message, "es")).toBe("Quiero una página. ¿Cuándo hablamos?");
  });

  it("une las opciones como en una frase, en cada idioma", () => {
    const inquiry = { name: "Panadería $& Sol", kind: store, needs: [google, languages] };
    expect(composeInquiry(inquiry, message, "es")).toBe(
      "Quiero una página para Panadería $& Sol. Tipo: tienda. " +
        "Necesito: aparecer en Google y español e inglés. ¿Cuándo hablamos?",
    );
    expect(composeInquiry(inquiry, message, "en")).toContain(
      "It should have: showing up on Google and Spanish and English.",
    );
  });
});

describe("borrador", () => {
  const first = refreshDraft(EMPTY_DRAFT, "uno");

  it("se actualiza solo mientras nadie lo cambie", () => {
    expect(refreshDraft(first, "dos")).toEqual({ text: "dos", generated: "dos" });
  });

  it("conserva lo que la persona escribió alrededor", () => {
    const extended = { ...first, text: "Buenas. uno Gracias." };
    expect(refreshDraft(extended, "$& dos").text).toBe("Buenas. $& dos Gracias.");
  });

  it("no toca un mensaje cambiado a mano, y vuelve a empezar si lo borran", () => {
    const own = { ...first, text: "Mi propio texto" };
    expect(isHandwritten(own)).toBe(true);
    expect(refreshDraft(own, "dos")).toBe(own);
    expect(refreshDraft({ ...first, text: " " }, "dos").text).toBe("dos");
  });
});

describe("emailLink", () => {
  it("lleva el asunto y el mensaje escritos", () => {
    expect(emailLink("a@b.co")).toBe("mailto:a@b.co");
    expect(emailLink("a@b.co", { subject: "Página & más", body: "Hola\n¿Hablamos?" })).toBe(
      "mailto:a@b.co?subject=P%C3%A1gina%20%26%20m%C3%A1s&body=Hola%0D%0A%C2%BFHablamos%3F",
    );
  });
});
