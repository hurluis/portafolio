import type { Language } from "@/shared/kernel/language";

export interface Repository {
  readonly name: string;
  readonly url: string;
  readonly isFork: boolean;
  /** Fecha del último cambio, en ISO 8601. */
  readonly pushedAt: string;
}

/** Ni las copias de otros ni el repositorio del perfil cuentan como trabajo reciente. */
export function latestWork(
  repositories: readonly Repository[],
  profileRepository: string,
): Repository | null {
  return repositories
    .filter(({ isFork, name }) => !isFork && name !== profileRepository)
    .reduce<Repository | null>(
      (latest, next) =>
        latest && Date.parse(latest.pushedAt) >= Date.parse(next.pushedAt) ? latest : next,
      null,
    );
}

const DAY = 24 * 60 * 60 * 1000;

/** "ayer", "hace 3 días" o, pasado mes y medio, "hace 2 meses". */
export function describeElapsed(date: string, now: number, language: Language): string {
  const days = Math.round((Date.parse(date) - now) / DAY);
  const format = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
  return Math.abs(days) > 45
    ? format.format(Math.round(days / 30), "month")
    : format.format(days, "day");
}
