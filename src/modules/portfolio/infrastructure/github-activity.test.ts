import { describe, expect, it, vi } from "vitest";

import { githubRepositoryGateway } from "./github-repository-gateway";
import { sessionActivityCache } from "./session-activity-cache";

const answer = (body: unknown, ok = true) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 403, json: () => Promise.resolve(body) }),
  );

const raw = {
  name: "tienda",
  html_url: "https://github.com/hurluis/tienda",
  fork: false,
  pushed_at: "2026-12-01T00:00:00Z",
};

describe("githubRepositoryGateway", () => {
  it("traduce la respuesta y descarta lo que no reconoce", async () => {
    answer([raw, { ...raw, html_url: "javascript:alert(1)" }, { name: 3 }, null]);
    expect(await githubRepositoryGateway("hurluis").listRecent()).toEqual([
      {
        name: "tienda",
        url: "https://github.com/hurluis/tienda",
        isFork: false,
        pushedAt: "2026-12-01T00:00:00Z",
      },
    ]);
  });

  it("falla si GitHub no responde bien", async () => {
    answer({}, false);
    await expect(githubRepositoryGateway("hurluis").listRecent()).rejects.toThrow("403");
    answer({ message: "raro" });
    await expect(githubRepositoryGateway("hurluis").listRecent()).rejects.toThrow("inesperado");
  });
});

describe("sessionActivityCache", () => {
  const repository = { name: "a", url: "u", isFork: false, pushedAt: "2026-12-01T00:00:00Z" };

  it("recuerda lo que guardó", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
    } as unknown as Storage;
    const cache = sessionActivityCache(() => storage);
    expect(cache.read()).toBeNull();
    cache.write(repository);
    expect(cache.read()).toEqual(repository);
  });

  it("sin almacenamiento, sigue como si nada", () => {
    const cache = sessionActivityCache(() => {
      throw new Error("bloqueado");
    });
    expect(() => cache.write(repository)).not.toThrow();
    expect(cache.read()).toBeNull();
  });
});
