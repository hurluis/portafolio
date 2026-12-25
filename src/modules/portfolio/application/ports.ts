import type { Repository } from "../domain/activity";

export interface RepositoryGateway {
  /** Repositorios públicos, del cambio más nuevo al más viejo. Falla si el servicio no responde. */
  listRecent(): Promise<readonly Repository[]>;
}

/** Memoria corta para no preguntar lo mismo en cada visita. */
export interface ActivityCache {
  read(): Repository | null;
  write(repository: Repository): void;
}
