import { findAll } from "./dom";

const MOVES: Readonly<Record<string, (current: number, last: number) => number>> = {
  ArrowRight: (current, last) => (current === last ? 0 : current + 1),
  ArrowLeft: (current, last) => (current === 0 ? last : current - 1),
  Home: () => 0,
  End: (_current, last) => last,
};

/** Pestañas accesibles: se mueven con las flechas y cada una muestra el panel que controla. */
export function mountTabs(tabList: HTMLElement): void {
  const tabs = findAll("[role=tab]", tabList);

  function select(selected: HTMLElement): void {
    for (const tab of tabs) {
      const active = tab === selected;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute("aria-controls") ?? "");
      if (panel) panel.hidden = !active;
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      const next = tabs[MOVES[event.key]?.(index, tabs.length - 1) ?? -1];
      if (!next) return;
      event.preventDefault();
      select(next);
      next.focus();
    });
  });
}
