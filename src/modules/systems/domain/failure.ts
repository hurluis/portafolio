/** Un solo programa con todo adentro, o servicios separados que se avisan por mensajes. */
export type SystemKind = "monolith" | "services";

export interface SystemState {
  readonly kind: SystemKind;
  readonly broken: readonly number[];
}

export type SystemOutcome = "healthy" | "all-stopped" | "one-down" | "some-down";

export const healthySystem = (kind: SystemKind): SystemState => ({ kind, broken: [] });

/**
 * Daña una parte o la repara. En un solo programa basta una falla para que todo se detenga, así que
 * dañar otra cambia la culpable. Los servicios fallan por separado.
 */
export function togglePart({ kind, broken }: SystemState, part: number): SystemState {
  if (broken.includes(part)) return { kind, broken: broken.filter((other) => other !== part) };
  return { kind, broken: kind === "monolith" ? [part] : [...broken, part] };
}

export function countWorking({ kind, broken }: SystemState, parts: number): number {
  if (kind === "monolith" && broken.length > 0) return 0;
  return parts - broken.length;
}

export function outcomeOf({ kind, broken }: SystemState): SystemOutcome {
  if (broken.length === 0) return "healthy";
  if (kind === "monolith") return "all-stopped";
  return broken.length === 1 ? "one-down" : "some-down";
}
