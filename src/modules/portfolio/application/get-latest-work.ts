import { latestWork, type Repository } from "../domain/activity";
import type { ActivityCache, RepositoryGateway } from "./ports";

/** El último proyecto en el que trabajé. Es un adorno: si GitHub no responde, la página sigue igual. */
export async function getLatestWork(deps: {
  repositories: RepositoryGateway;
  cache: ActivityCache;
  profileRepository: string;
}): Promise<Repository | null> {
  const known = deps.cache.read();
  if (known) return known;
  try {
    const latest = latestWork(await deps.repositories.listRecent(), deps.profileRepository);
    if (latest) deps.cache.write(latest);
    return latest;
  } catch {
    return null;
  }
}
