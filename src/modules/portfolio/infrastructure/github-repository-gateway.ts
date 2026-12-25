import type { RepositoryGateway } from "../application/ports";
import type { Repository } from "../domain/activity";

function toRepository(raw: unknown): Repository | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { name, html_url, fork, pushed_at } = raw as Record<string, unknown>;
  if (typeof name !== "string" || typeof html_url !== "string" || typeof pushed_at !== "string") {
    return null;
  }
  if (!html_url.startsWith("https://github.com/")) return null;
  return { name, url: html_url, isFork: fork === true, pushedAt: pushed_at };
}

/** Lee los repositorios públicos de una persona en GitHub, sin llave. */
export const githubRepositoryGateway = (user: string): RepositoryGateway => ({
  async listRecent() {
    const url = `https://api.github.com/users/${encodeURIComponent(user)}/repos?sort=pushed&per_page=5`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`GitHub respondió ${response.status}`);
    const body: unknown = await response.json();
    if (!Array.isArray(body)) throw new Error("GitHub respondió algo inesperado");
    return body.map(toRepository).filter((repository) => repository !== null);
  },
});
