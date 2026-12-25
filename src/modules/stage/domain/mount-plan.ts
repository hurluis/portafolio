export interface SlotStatus {
  readonly open: boolean;
  readonly failed: boolean;
  /** Se armó para otra orientación de pantalla. */
  readonly outdated: boolean;
}

export interface MountPlan {
  readonly close: readonly number[];
  readonly open: number | null;
}

/**
 * Qué escenas soltar y cuál abrir. Primero la que está más cerca y luego sus vecinas, sin prisa.
 * En equipos pequeños solo se conservan la cercana y las de los lados.
 */
export function planMounts(
  slots: readonly SlotStatus[],
  options: { nearest: number; current: number | null; compact: boolean; idle: boolean },
): MountPlan {
  const { nearest, current, compact, idle } = options;
  const close = slots.flatMap((slot, index) => {
    const far = compact && Math.abs(index - nearest) > 1;
    return slot.open && (far || (slot.outdated && index !== current)) ? [index] : [];
  });
  const missing = [nearest, nearest + 1, nearest - 1].find((index) => {
    const slot = slots[index];
    return slot && !slot.open && !slot.failed;
  });
  const canOpen = missing !== undefined && (missing === nearest || idle);
  return { close, open: canOpen ? missing : null };
}
