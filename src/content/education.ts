import type { Course, EducationContent } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

export const courses: readonly Course[] = [
  {
    name: both("Desarrollo de Aplicaciones Web", "Web Application Development"),
    projectIds: ["tienda", "huella-verde"],
  },
  {
    name: both("Arquitectura de Software", "Software Architecture"),
    projectIds: ["tienda", "aseguradora", "plataforma-educativa"],
  },
  {
    name: both("Validación y Verificación de Software", "Software Verification and Validation"),
    projectIds: ["xwiki", "cocina-compartida"],
  },
  { name: both("Aplicaciones Móviles", "Mobile Applications"), projectIds: ["itinerario"] },
  {
    name: both("Proyecto de Ingeniería II", "Engineering Project II"),
    projectIds: ["landingforge"],
  },
  {
    name: both("Análisis Predictivo de Datos", "Predictive Data Analysis"),
    projectIds: ["pronostico"],
  },
  { name: both("Ingeniería de Requisitos", "Requirements Engineering"), projectIds: ["saint"] },
  {
    name: both("Emprendimiento e Innovación", "Entrepreneurship and Innovation"),
    projectIds: ["traza"],
  },
];

export const education: EducationContent = {
  title: both("Lo que estudié, con su prueba", "What I studied, and the proof"),
  lead: both(
    "Ingeniería de Sistemas en la Universidad de Medellín. Estas son las materias que terminaron en un proyecto.",
    "Systems Engineering at Universidad de Medellín. These are the courses that ended in a project.",
  ),
  facts: [
    {
      label: both("Hecho", "Done"),
      value: both("Curso básico de ciberseguridad", "Basic cybersecurity course"),
    },
    {
      label: both("En curso", "In progress"),
      value: both("Certificación de inglés B2", "B2 English certification"),
    },
    {
      label: both("Lo que sigue", "Next"),
      value: both(
        "Ciberseguridad, infraestructura tecnológica y gestión de proyectos",
        "Cybersecurity, IT infrastructure and project management",
      ),
    },
  ],
};
