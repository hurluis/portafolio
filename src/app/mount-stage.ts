import { wall } from "@/content/site";
import { sales } from "@/content/commerce";
import { testRun } from "@/content/quality";
import { orderJourney } from "@/content/systems";
import {
  createStageDirector,
  listenToPointer,
  loadThreeEngine,
  stageSections,
  type SceneLabels,
  type SceneSignal,
  type StageDirector,
  type StageEngine,
} from "@/modules/stage";
import { translatorFor, type Language } from "@/shared/kernel/language";

import type { Device } from "./device";

export interface MountedStage {
  /** Arma las escenas de la página recién escrita. */
  open(root: HTMLElement, language: Language): void;
  send(signal: SceneSignal): void;
}

export function sceneLabels(language: Language): SceneLabels {
  const t = translatorFor(language);
  const { screen, ordersPerHour, hours } = sales;
  const { modules, services, messages, chat } = orderJourney;
  return {
    greetings: wall.greetings[language],
    thanks: t(wall.thanks),
    tests: testRun,
    sales: {
      ad: screen.ad[language],
      sponsored: t(screen.sponsored),
      product: {
        name: t(screen.product.name),
        price: screen.product.price,
        reasons: screen.product.reasons[language],
        option: {
          name: t(screen.product.option.name),
          values: screen.product.option.values[language],
        },
        addToCart: t(screen.product.addToCart),
        buyNow: t(screen.product.buyNow),
      },
      buy: t(screen.buy),
      store: t(screen.store),
      shopifyIcon: document.querySelector("#icon-shopify path")?.getAttribute("d") ?? "",
      seller: {
        orders: t(screen.seller.orders),
        newOrder: t(screen.seller.newOrder),
        wholeDay: t(screen.seller.wholeDay),
        pickHour: t(screen.seller.pickHour),
        busiest: t(screen.seller.busiest),
        axis: screen.seller.axis[language],
      },
      ordersPerHour,
      hours: hours[language],
    },
    systems: {
      modules: modules.map(t),
      services: services.map(t),
      messages: t(messages),
      chat: { sender: t(chat.sender), message: chat.message[language] },
    },
  };
}

/**
 * Un solo lienzo detrás de toda la página. El motor llega después que el texto; mientras tanto, y si no
 * hay WebGL, la página muestra sus imágenes.
 */
export function mountStage(canvas: HTMLCanvasElement, device: Device): MountedStage {
  const { compact, still, touch, maxPixelRatio } = device;
  const page = document.documentElement;
  const lost = new AbortController();
  /** Lo último que supo el escenario de cada tema: se lo repite a las escenas que se arman después. */
  const known = new Map<SceneSignal["type"], SceneSignal>();
  let engine: StageEngine | null = null;
  let director: StageDirector | null = null;
  let current: { root: HTMLElement; language: Language } | null = null;

  function giveUp(): void {
    page.classList.remove("has-3d");
    lost.abort();
  }

  function direct(): void {
    if (!engine || !current) return;
    const { root, language } = current;
    director?.close();
    director = createStageDirector({
      engine,
      sections: stageSections(root, still),
      labels: sceneLabels(language),
      maxPixelRatio,
      compact,
      still,
      onError: (error) => console.error(error),
    });
    for (const signal of known.values()) director.send(signal);
  }

  function frame(now: number): void {
    if (lost.signal.aborted) return;
    if (!document.hidden) {
      director?.tick(now, { width: window.innerWidth, height: canvas.clientHeight });
    }
    requestAnimationFrame(frame);
  }

  if (page.classList.contains("has-3d")) {
    canvas.addEventListener("webglcontextlost", giveUp);
    listenToPointer(
      canvas,
      { point: (pointer) => director?.point(pointer), tap: () => director?.tap() },
      touch,
      lost.signal,
    );
    loadThreeEngine({ canvas, compact, still }).then((loaded) => {
      engine = loaded;
      direct();
      requestAnimationFrame(frame);
    }, giveUp);
  }

  return {
    open(root, language) {
      current = { root, language };
      direct();
    },
    send(signal) {
      if (signal.type !== "write") known.set(signal.type, signal);
      director?.send(signal);
    },
  };
}
