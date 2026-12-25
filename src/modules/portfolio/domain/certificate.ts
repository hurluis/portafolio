import type { Text } from "@/shared/kernel/language";

/** Un curso terminado, con su certificado. `name` es el nombre oficial, sin traducir. */
export interface Certificate {
  readonly name: string;
  readonly learned: Text;
  readonly date: Text;
  readonly file: string;
  readonly preview: string;
  readonly technologies: readonly string[];
}

/** El respaldo de una tecnología que se estudió, aunque no tenga un proyecto. */
export const certificatesFor = (
  certificates: readonly Certificate[],
  technologyId: string,
): readonly Certificate[] =>
  certificates.filter(({ technologies }) => technologies.includes(technologyId));
