import { clamp, progressIn, smootherstep } from "@/shared/kernel/interpolation";

/** Dónde está una sección respecto a la ventana, en píxeles. */
export interface SectionBounds {
  readonly top: number;
  readonly bottom: number;
}

export interface StageFocus {
  /** La sección que se dibuja, o `null` si ninguna está a la vista. */
  readonly current: number | null;
  /** La más cercana, para prepararla antes de que llegue. */
  readonly nearest: number;
  /** Oscurecimiento entre dos escenas seguidas: 0 se ve todo, 1 es negro. */
  readonly fade: number;
}

const distanceToView = ({ top, bottom }: SectionBounds, height: number): number =>
  Math.max(top - height, -bottom);

/** Una escena manda mientras cubre el centro de la ventana; si ninguna lo cubre, manda la primera visible. */
export function focusOn(sections: readonly SectionBounds[], height: number): StageFocus {
  const distances = sections.map((bounds) => distanceToView(bounds, height));
  const nearest = distances.indexOf(Math.min(...distances));
  const visible = sections.flatMap((_, index) => ((distances[index] ?? 0) < 0 ? [index] : []));
  const centered = visible.find((index) => {
    const bounds = sections[index];
    return bounds && bounds.top <= height / 2 && bounds.bottom > height / 2;
  });
  const current = centered ?? visible[0] ?? null;
  return { current, nearest, fade: fadeBetween(sections, visible, height) };
}

/** Si dos escenas se tocan sin nada en medio, el cambio pasa por negro en el centro de la ventana. */
function fadeBetween(
  sections: readonly SectionBounds[],
  visible: readonly number[],
  height: number,
): number {
  for (const index of visible) {
    const bounds = sections[index];
    const next = sections[index + 1];
    if (!bounds || !next || !visible.includes(index + 1) || Math.abs(next.top - bounds.bottom) > 1)
      continue;
    const distance = Math.abs(bounds.bottom - height / 2) / height;
    return 1 - smootherstep(progressIn(distance, 0.04, 0.4));
  }
  return 0;
}

/** Avance del recorrido: 0 al fijarse la sección, 1 cuando se suelta. */
export function travelProgress({ top, bottom }: SectionBounds, height: number): number {
  const distance = bottom - top - height;
  return distance > 1 ? clamp(-top / distance) : 0;
}
