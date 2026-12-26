import { Layer } from "effect";
import { vi } from "@effect/vitest";
import type { Env } from "../env";
import { WorkerEnv } from "../lib/runtime/worker-env";

export const fakeRoomNamespace = (answer: (request: Request) => Response) => {
  const roomFetch = vi.fn(async (request: Request) => answer(request));
  const idFromName = vi.fn((name: string) => `id:${name}`);
  const env = { ROOM_DO: { idFromName, get: () => ({ fetch: roomFetch }) } } as unknown as Env;
  return { layer: Layer.succeed(WorkerEnv, env), roomFetch, idFromName };
};
