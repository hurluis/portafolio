import type { ActivityCache } from "../application/ports";
import type { Repository } from "../domain/activity";

const KEY = "latest-work";

/** Guarda la respuesta mientras la pestaña está abierta. En modo privado puede no haber dónde. */
export const sessionActivityCache = (storage: () => Storage): ActivityCache => ({
  read() {
    try {
      return JSON.parse(storage().getItem(KEY) ?? "null") as Repository | null;
    } catch {
      return null;
    }
  },
  write(repository) {
    try {
      storage().setItem(KEY, JSON.stringify(repository));
    } catch {
      // Sin espacio o sin permiso: se vuelve a preguntar en la próxima visita.
    }
  },
});
