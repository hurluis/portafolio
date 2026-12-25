import type { Certificate, Course, EducationContent } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

export const courses: readonly Course[] = [
  {
    name: both("Desarrollo de Aplicaciones Web", "Web Application Development"),
    projectIds: ["tienda", "huella-verde"],
  },
  {
    name: both("Arquitectura de Software", "Software Architecture"),
    projectIds: ["tienda", "centro-medico", "aseguradora", "plataforma-educativa"],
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

/**
 * Los tres dicen que el curso se terminó. La certificación NSE es otra cosa: se gana con un examen.
 * Lo aprendido resume la descripción oficial de cada curso.
 */
export const certificates: readonly Certificate[] = [
  {
    name: "Cybersecurity and Cloud Fundamentals 1.0",
    learned: both(
      "Las amenazas de hoy y las bases de la seguridad en redes y en la nube.",
      "Today’s threats and the basics of network and cloud security.",
    ),
    date: both("ago 2026", "Aug 2026"),
    file: "certificates/fortinet-cybersecurity-and-cloud-fundamentals.pdf",
    preview: "certificates/fortinet-cybersecurity-and-cloud-fundamentals.jpg",
    technologies: ["cybersecurity"],
  },
  {
    name: "Introduction to Next Generation Firewall 1.0",
    learned: both(
      "Qué es un firewall de nueva generación y cuáles son sus funciones principales.",
      "What a next-generation firewall is and what its core features do.",
    ),
    date: both("nov 2026", "Nov 2026"),
    file: "certificates/fortinet-introduction-to-next-generation-firewall.pdf",
    preview: "certificates/fortinet-introduction-to-next-generation-firewall.jpg",
    technologies: ["cybersecurity", "firewalls"],
  },
  {
    name: "FortiGate 7.6 Operator",
    learned: both(
      "Proteger una red con las funciones más usadas de un FortiGate, practicadas en simulaciones.",
      "Securing a network with the most common FortiGate features, practiced in simulations.",
    ),
    date: both("nov 2026", "Nov 2026"),
    file: "certificates/fortinet-fortigate-operator.pdf",
    preview: "certificates/fortinet-fortigate-operator.jpg",
    technologies: ["cybersecurity", "firewalls", "fortigate"],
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
      label: both("Promedio del último semestre", "Last semester’s average"),
      value: both(
        "4,67 de 5, con 5,0 en Redes y 4,9 en Análisis Predictivo de Datos",
        "4.67 out of 5, with 5.0 in Networking and 4.9 in Predictive Data Analysis",
      ),
    },
    {
      label: both("En curso", "In progress"),
      value: both("Certificación de inglés B2", "B2 English certification"),
    },
    {
      label: both("Materias que me faltan", "Courses left"),
      value: both(
        "Ciberseguridad, infraestructura tecnológica y gestión de proyectos",
        "Cybersecurity, IT infrastructure and project management",
      ),
    },
  ],
  certificates: {
    title: both("Certificados en ciberseguridad", "Cybersecurity certificates"),
    lead: both(
      "Tres cursos de Fortinet, la empresa que hace los firewalls FortiGate. Corresponden a sus niveles NSE 1, 2 y 3.",
      "Three courses by Fortinet, the company behind FortiGate firewalls. They match its NSE 1, 2 and 3 levels.",
    ),
  },
};
