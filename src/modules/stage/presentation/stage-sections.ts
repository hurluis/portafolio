import { find, findAll } from "@/shared/ui/dom";

import type { StageSection } from "../application/ports";
import { captionVisibility } from "../domain/captions";
import type { SceneName } from "../domain/scene";

const CAPTION_SHIFT = 20;
const CAPTION_BLUR = 7;

/** Une cada sección de la página con el escenario, que no conoce el navegador. */
export function stageSections(root: ParentNode, still: boolean): readonly StageSection[] {
  return findAll(".scene", root).map((element): StageSection => {
    const panel = element.querySelector<HTMLElement>("[data-panel]");
    const captions = findAll("[data-from]", element).map((caption) => ({
      caption,
      from: Number(caption.dataset["from"]),
      to: Number(caption.dataset["to"]),
      shown: Number.NaN,
    }));

    return {
      scene: element.dataset["scene"] as SceneName,
      closing: "closing" in element.dataset,
      captions,
      bounds: () => element.getBoundingClientRect(),
      panelTop: () => (panel ? panel.offsetTop / find(".scene__view", element).offsetHeight : null),
      setStatus: (status) => {
        element.dataset["status"] = status;
      },
      showCaptions(progress) {
        for (const item of captions) {
          const visibility = captionVisibility(item, progress);
          if (visibility === item.shown) continue;
          item.shown = visibility;
          const { style } = item.caption;
          const direction = progress < (item.from + item.to) / 2 ? 1 : -1;
          style.opacity = String(visibility);
          style.visibility = visibility > 0.01 ? "visible" : "hidden";
          const away = still ? 0 : 1 - visibility;
          style.transform = away ? `translateY(${away * CAPTION_SHIFT * direction}px)` : "";
          // Entra en foco, igual que la escena que lo acompaña.
          style.filter = away ? `blur(${away * CAPTION_BLUR}px)` : "";
        }
      },
    };
  });
}
