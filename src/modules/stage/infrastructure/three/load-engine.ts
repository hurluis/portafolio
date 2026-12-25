import type { StageEngine } from "../../application/ports";
import type { ThreeEngineOptions } from "./engine";

/** Three.js pesa más que toda la página: se descarga aparte, y solo donde hay WebGL. */
export async function loadThreeEngine(options: ThreeEngineOptions): Promise<StageEngine> {
  const { createThreeEngine } = await import("./engine");
  return createThreeEngine(options);
}
