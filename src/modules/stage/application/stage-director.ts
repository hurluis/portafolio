import { clamp, damping, lerp } from "@/shared/kernel/interpolation";

import { settleOnCaption } from "../domain/captions";
import { focusOn, travelProgress, type SectionBounds } from "../domain/focus";
import { planMounts } from "../domain/mount-plan";
import { adjustPixelRatio, SLOWEST_FRAME, startingPixelRatio } from "../domain/pixel-ratio";
import type { ScenePointer, SceneSignal } from "../domain/scene";
import type { OpenScene, SceneLabels, StageEngine, StageSection } from "./ports";

const SCROLL_FOLLOW = 7;
const LONGEST_FRAME = 0.1;
/** Tiempo en milisegundos que una escena quieta se sigue dibujando después de un cambio. */
const WAKE = { enter: 1500, scroll: 900, resize: 400, open: 1500 };
const REST_BETWEEN_MOUNTS = 900;
/** Avance por cuadro que ya no se nota, y cuánto debe durar esa quietud para subir la nitidez. */
const STILLNESS = { step: 2e-4, after: 250 };

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

export interface StageDirector {
  tick(now: number, viewport: Viewport): void;
  send(signal: SceneSignal): void;
  point(pointer: ScenePointer): void;
  tap(): void;
  close(): void;
}

interface Slot {
  readonly section: StageSection;
  scene: OpenScene | null;
  failed: boolean;
  upright: boolean;
  progress: number;
}

/**
 * Decide qué escena se ve, cuándo se arma cada una y cuándo descansa. Hay un solo lienzo para toda la
 * página, así que solo se dibuja la sección que está a la vista.
 */
export function createStageDirector(deps: {
  engine: StageEngine;
  sections: readonly StageSection[];
  labels: SceneLabels;
  maxPixelRatio: number;
  compact: boolean;
  still: boolean;
  onError?: (error: unknown) => void;
}): StageDirector {
  const { engine, sections, labels, maxPixelRatio, compact, still } = deps;
  const slots: Slot[] = sections.map((section) => ({
    section,
    scene: null,
    failed: false,
    upright: false,
    progress: 0,
  }));
  const signals = new Map<SceneSignal["type"], SceneSignal>();

  let pointer: ScenePointer = { x: 0, y: 0, inside: false };
  let active: Slot | null = null;
  let opening = false;
  let closed = false;
  let restUntil = 0;
  let awakeUntil = 0;
  let lastTick = 0;
  let lastTop = Number.NaN;
  let size = "";
  let movedAt = 0;
  let pace: keyof typeof SLOWEST_FRAME = "moving";
  const resolution = {
    moving: startingPixelRatio(maxPixelRatio),
    resting: startingPixelRatio(maxPixelRatio),
  };

  /** En movimiento nunca pide más de lo que el equipo ya mostró que alcanza estando quieto. */
  const sharpest = () => (pace === "moving" ? resolution.resting.ratio : maxPixelRatio);

  const wake = (now: number, duration: number) => {
    awakeUntil = Math.max(awakeUntil, now + duration);
  };

  function closeSlot(slot: Slot): void {
    slot.scene?.close();
    slot.scene = null;
    slot.section.setStatus("closed");
    if (active === slot) active = null;
  }

  async function openSlot(slot: Slot, upright: boolean): Promise<void> {
    opening = true;
    slot.upright = upright;
    try {
      const { scene, closing } = slot.section;
      const opened = await engine.open(scene, { upright, closing, labels });
      if (closed) return opened.close();
      signals.forEach((signal) => opened.receive(signal));
      slot.scene = opened;
      slot.section.setStatus("ready");
    } catch (error) {
      slot.failed = true;
      if (!closed) slot.section.setStatus("failed");
      deps.onError?.(error);
    } finally {
      opening = false;
      restUntil = lastTick + REST_BETWEEN_MOUNTS;
      wake(lastTick, WAKE.open);
    }
    return undefined;
  }

  function attend(now: number, nearest: number, current: number | null, upright: boolean): void {
    const status = slots.map((slot) => ({
      open: slot.scene !== null,
      failed: slot.failed,
      outdated: slot.upright !== upright,
    }));
    const plan = planMounts(status, { nearest, current, compact, idle: now > restUntil });
    plan.close.forEach((index) => slots[index] && closeSlot(slots[index]));
    const next = plan.open === null || opening ? undefined : slots[plan.open];
    if (!next) return;
    if (plan.open === nearest) next.section.setStatus("waiting");
    void openSlot(next, upright);
  }

  function fit({ width, height }: Viewport, now: number): void {
    const ratio = Math.min(resolution[pace].ratio, sharpest());
    const next = `${width}x${height}@${ratio}`;
    if (next === size) return;
    size = next;
    engine.resize({ width, height, pixelRatio: maxPixelRatio, drawnRatio: ratio });
    wake(now, WAKE.resize);
  }

  /** Acerca el avance dibujado al del scroll, para que no salte con cada paso de la rueda. */
  function follow(slot: Slot, bounds: SectionBounds, height: number, elapsed: number): number {
    const travelled = travelProgress(bounds, height);
    if (still) return settleOnCaption(slot.section.captions, travelled);
    const arrived = Math.abs(travelled - slot.progress) < 1e-5;
    return arrived ? travelled : lerp(slot.progress, travelled, damping(SCROLL_FOLLOW, elapsed));
  }

  function tick(now: number, viewport: Viewport): void {
    const elapsed = clamp((now - lastTick) / 1000, 0, LONGEST_FRAME);
    lastTick = now;
    fit(viewport, now);

    const upright = viewport.width / viewport.height < 0.85;
    const bounds = sections.map((section) => section.bounds());
    const focus = focusOn(bounds, viewport.height);
    attend(now, focus.nearest, focus.current, upright);

    const slot = focus.current === null ? undefined : slots[focus.current];
    const place = focus.current === null ? undefined : bounds[focus.current];
    if (!slot || !place) {
      active = null;
      return;
    }
    if (slot.scene && slot.upright !== upright) closeSlot(slot);

    const entering = slot.scene !== null && active !== slot;
    if (entering) {
      active = slot;
      slot.scene?.enter();
      slot.progress = travelProgress(place, viewport.height);
      wake(now, WAKE.enter);
    }
    const progress = follow(slot, place, viewport.height, elapsed);
    if (progress !== slot.progress || place.top !== lastTop) wake(now, WAKE.scroll);
    const step = Math.abs(progress - slot.progress);
    if (entering || step > STILLNESS.step || place.top !== lastTop) movedAt = now;
    slot.progress = progress;
    lastTop = place.top;
    slot.section.showCaptions(progress);

    if (!slot.scene || (!slot.scene.animated && now > awakeUntil)) return;
    slot.scene.render({
      progress,
      now: now / 1000,
      elapsed,
      pointer,
      fade: focus.fade,
      panelTop: slot.section.panelTop(),
    });
    if (!opening && now > restUntil)
      resolution[pace] = adjustPixelRatio(
        resolution[pace],
        elapsed,
        sharpest(),
        SLOWEST_FRAME[pace],
      );
    pace = now - movedAt > STILLNESS.after ? "resting" : "moving";
  }

  slots.forEach(({ section }) => section.showCaptions(0));

  return {
    tick,
    send(signal) {
      signals.set(signal.type, signal);
      slots.forEach((slot) => slot.scene?.receive(signal));
      wake(lastTick, WAKE.open * 2);
    },
    point(next) {
      pointer = next;
      if (next.inside) wake(lastTick, WAKE.enter);
    },
    tap: () => active?.scene?.tap(pointer),
    close() {
      closed = true;
      slots.forEach(closeSlot);
    },
  };
}
