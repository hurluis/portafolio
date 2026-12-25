import type { StageDirector } from "../application/stage-director";

const CONTROLS = "a, button, input, label, textarea";

/** Lleva a la escena los movimientos y toques que no son para un botón o un enlace. */
export function listenToPointer(
  canvas: HTMLElement,
  director: Pick<StageDirector, "point" | "tap">,
  touch: boolean,
  signal: AbortSignal,
): void {
  const sceneUnder = (event: Event) =>
    event.target instanceof Element && event.target.closest(".scene") !== null;

  function point(event: MouseEvent): void {
    director.point({
      x: (event.clientX / window.innerWidth) * 2 - 1,
      y: 1 - (event.clientY / canvas.clientHeight) * 2,
      inside: true,
    });
  }
  const leave = () => director.point({ x: 0, y: 0, inside: false });

  window.addEventListener("pointermove", (event) => (sceneUnder(event) ? point(event) : leave()), {
    signal,
    passive: true,
  });
  window.addEventListener(
    "click",
    (event) => {
      if (!sceneUnder(event) || (event.target as Element).closest(CONTROLS)) return;
      point(event);
      director.tap();
      if (touch) leave();
    },
    { signal },
  );
  document.addEventListener("pointerleave", leave, { signal });
  for (const type of ["pointerup", "pointercancel"] as const) {
    document.addEventListener(type, (event) => event.pointerType !== "mouse" && leave(), {
      signal,
    });
  }
}
