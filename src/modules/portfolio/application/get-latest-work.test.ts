import { describe, expect, it, vi } from "vitest";

import type { Repository } from "../domain/activity";
import { getLatestWork } from "./get-latest-work";
import type { ActivityCache } from "./ports";

const store: Repository = {
  name: "tienda",
  url: "https://github.com/hurluis/tienda",
  isFork: false,
  pushedAt: "2026-12-01T00:00:00Z",
};

function memory(initial: Repository | null = null): ActivityCache {
  let value = initial;
  return {
    read: () => value,
    write: (repository) => {
      value = repository;
    },
  };
}

describe("getLatestWork", () => {
  it("pregunta una vez y recuerda la respuesta", async () => {
    const listRecent = vi.fn().mockResolvedValue([store]);
    const deps = { repositories: { listRecent }, cache: memory(), profileRepository: "hurluis" };
    expect(await getLatestWork(deps)).toEqual(store);
    expect(await getLatestWork(deps)).toEqual(store);
    expect(listRecent).toHaveBeenCalledOnce();
  });

  it("no rompe la página si el servicio falla", async () => {
    const listRecent = vi.fn().mockRejectedValue(new Error("403"));
    const deps = { repositories: { listRecent }, cache: memory(), profileRepository: "hurluis" };
    expect(await getLatestWork(deps)).toBeNull();
  });
});
