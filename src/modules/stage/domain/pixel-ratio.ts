export interface PixelRatioState {
  readonly ratio: number;
  readonly slowFrames: number;
  readonly fastFrames: number;
}

const SLOW_FRAME = 0.024;
const FAST_FRAME = 0.013;
const MIN_RATIO = 0.8;

export const startingPixelRatio = (ratio: number): PixelRatioState => ({
  ratio,
  slowFrames: 0,
  fastFrames: 0,
});

/** Baja la resolución si el equipo no alcanza a dibujar a tiempo, y la recupera si le sobra. */
export function adjustPixelRatio(
  state: PixelRatioState,
  elapsed: number,
  maxRatio: number,
): PixelRatioState {
  if (elapsed > SLOW_FRAME) {
    if (state.slowFrames >= 24 && state.ratio > MIN_RATIO)
      return startingPixelRatio(Math.max(MIN_RATIO, state.ratio * 0.85));
    return { ...state, slowFrames: state.slowFrames + 1, fastFrames: 0 };
  }
  const slowFrames = Math.max(0, state.slowFrames - 0.5);
  if (elapsed >= FAST_FRAME) return { ...state, slowFrames };
  if (state.fastFrames >= 500 && state.ratio < maxRatio)
    return { ratio: Math.min(maxRatio, state.ratio * 1.1), slowFrames, fastFrames: 0 };
  return { ...state, slowFrames, fastFrames: state.fastFrames + 1 };
}
