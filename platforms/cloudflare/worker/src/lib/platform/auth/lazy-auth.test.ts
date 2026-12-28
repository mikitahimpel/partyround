import { describe, expect, it } from "@effect/vitest";
import { makeLazyInstance } from "./lazy-auth";

const SHORT_TIMEOUT_MS = 20;

type Fake = { readonly id: number; readonly $context: Promise<unknown> };

const never = new Promise<unknown>(() => {});

const counter = (contexts: ReadonlyArray<Promise<unknown>>) => {
  let created = 0;
  const create = (): Fake => {
    const id = created;
    created += 1;
    return { id, $context: contexts[id] ?? Promise.resolve() };
  };
  return { create, created: () => created };
};

describe("makeLazyInstance", () => {
  it("creates nothing until a request needs it", () => {
    const fakes = counter([]);

    makeLazyInstance(fakes.create, SHORT_TIMEOUT_MS);

    expect(fakes.created()).toBe(0);
  });

  it("reuses an instance once it is ready", async () => {
    const fakes = counter([]);
    const acquire = makeLazyInstance(fakes.create, SHORT_TIMEOUT_MS);

    const first = await acquire();
    const second = await acquire();

    expect(second).toBe(first);
    expect(fakes.created()).toBe(1);
  });

  it("replaces an instance whose start never settles, as when its request was dropped", async () => {
    const fakes = counter([never]);
    const acquire = makeLazyInstance(fakes.create, SHORT_TIMEOUT_MS);

    const instance = await acquire();

    expect(instance.id).toBe(1);
    expect(await acquire()).toBe(instance);
  });

  it("tries again after a failed start", async () => {
    const fakes = counter([Promise.reject(new Error("D1 unavailable"))]);
    const acquire = makeLazyInstance(fakes.create, SHORT_TIMEOUT_MS);

    await expect(acquire()).rejects.toThrow("D1 unavailable");
    const instance = await acquire();

    expect(instance.id).toBe(1);
  });
});
