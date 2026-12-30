export interface PixelRatioState {
  readonly ratio: number;
  /** Cuadros y segundos de la medición en curso. */
  readonly frames: number;
  readonly seconds: number;
  /** Mediciones seguidas con tiempo de sobra, y cuántas hacen falta para volver a subir. */
  readonly calm: number;
  readonly patience: number;
  /** Cómo iba antes de la última bajada, para saber si sirvió. */
  readonly before: { readonly ratio: number; readonly mean: number } | null;
  /** Cuadro que se acepta porque bajar la resolución no lo hizo más rápido. */
  readonly tolerated: number;
}

/**
 * Lo más que puede tardar un cuadro. Con la página en movimiento, unos 33 por segundo: por debajo se nota
 * el salto, y por encima se nota más la imagen borrosa. Quieta manda la nitidez, hasta unos 28.
 */
export const SLOWEST_FRAME = { moving: 0.03, resting: 0.036 } as const;
const MEASURE = { seconds: 0.4, frames: 6 };
/** Un tirón suelto no dice que el equipo sea lento: cuenta, como mucho, por este múltiplo del límite. */
const STALL = 1.5;
/**
 * Bajar la resolución tiene que servir de algo: cuando ya se dibuja menos de la mitad de los píxeles, por
 * lo menos esta parte del ahorro se tiene que notar. Con una bajada menor podría ser el paisaje que cambió.
 */
const WORTH_IT = { pixels: 0.5, share: 0.3 };
const MIN_RATIO = 0.8;
/** Por encima de esta parte de los puntos la imagen se ve definida: de ahí solo baja si va a tirones. */
const STILL_SHARP = 0.8;
const LONGEST_PATIENCE = 64;

export const startingPixelRatio = (ratio: number): PixelRatioState => ({
  ratio,
  frames: 0,
  seconds: 0,
  calm: 0,
  patience: 2,
  before: null,
  tolerated: 0,
});

/** Baja la resolución si el equipo no alcanza a dibujar a tiempo, y la recupera si le sobra. */
export function adjustPixelRatio(
  state: PixelRatioState,
  elapsed: number,
  maxRatio: number,
  wanted: number = SLOWEST_FRAME.moving,
): PixelRatioState {
  const slowest = Math.max(wanted, state.tolerated);
  const frames = state.frames + 1;
  const seconds = state.seconds + Math.min(elapsed, slowest * STALL);
  if (seconds < MEASURE.seconds || frames < MEASURE.frames) return { ...state, frames, seconds };

  const mean = seconds / frames;
  const ratio = Math.min(state.ratio, maxRatio);
  const tolerated = mean < wanted ? 0 : state.tolerated;
  const measured = { ...state, ratio, tolerated, frames: 0, seconds: 0 };
  if (mean > slowest) {
    const { before } = state;
    const saved = before ? 1 - (ratio / before.ratio) ** 2 : 0;
    // Con todos los cuadros en el tope no se sabe cuánto tardan de verdad: ahí sí se sigue bajando.
    const known = mean < slowest * STALL * 0.95;
    const helped = before && before.mean - mean > before.mean * saved * WORTH_IT.share;
    if (before && known && !helped && saved > WORTH_IT.pixels)
      return { ...measured, ratio: before.ratio, calm: 0, before: null, tolerated: mean * 1.3 };
    const floor = mean > SLOWEST_FRAME.resting ? MIN_RATIO : maxRatio * STILL_SHARP;
    if (ratio <= floor) return { ...measured, calm: 0 };
    // El costo crece con el área: baja de una vez a lo que el equipo sí alcanza, porque cada cambio de
    // tamaño es un tirón. Si no aguantó, la próxima espera más: la imagen no va y viene.
    const fits = ratio * Math.max(0.6, Math.sqrt((slowest * 0.72) / mean));
    const patience = Math.min(LONGEST_PATIENCE, state.patience * 2);
    const lower = Math.max(floor, fits);
    return {
      ...measured,
      ratio: lower,
      calm: 0,
      patience,
      before: before ?? (known ? { ratio, mean } : null),
    };
  }
  const calm = mean < slowest * 0.75 ? state.calm + 1 : 0;
  if (calm < state.patience || ratio >= maxRatio) return { ...measured, calm, before: null };
  return { ...measured, ratio: Math.min(maxRatio, ratio * 1.15), calm: 0, before: null };
}
