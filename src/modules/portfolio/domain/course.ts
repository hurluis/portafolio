import type { Text } from "@/shared/kernel/language";

/** Una materia y los proyectos que salieron de ella. */
export interface Course {
  readonly name: Text;
  readonly projectIds: readonly string[];
}
