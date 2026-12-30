import { describe, expect, it } from "vitest";
import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { AtomRegistry } from "effect/reactivity";
import type { CreatePackPayload, Pack } from "@partyround/protocol-library";
import { httpTransportAtom } from "./api-client";
import { playPackAtom } from "./first-run-atoms";
import { sessionConfigAtom } from "./session-config";

type Call = { readonly method: string; readonly path: string; readonly body: unknown };

const NOW = 1_800_000_000_000;

const quiz: CreatePackPayload = {
  gameId: "quiz",
  title: "Warm-up quiz",
  language: "en",
  content: {
    questions: [
      {
        id: "q1",
        question: "How many legs does a spider have?",
        controlType: "single-select",
        options: [
          { id: "a", label: "6" },
          { id: "b", label: "8" },
        ],
        correctAnswers: ["b"],
        difficulty: "easy",
      },
    ],
  },
};

const storedPack = (id: string, draft: CreatePackPayload) => ({
  ...draft,
  id,
  ownerId: "ana",
  source: "manual",
  createdAt: NOW,
  updatedAt: NOW,
});

const room = {
  id: "room-1",
  code: "ABC123",
  name: "Warm-up quiz",
  mode: "quiz",
  status: "open",
  maxPlayers: 8,
  createdBy: "ana",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
};

const json = (body: unknown, status = 200) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

// A small fake of the API: answers the calls these atoms make and records them in order.
const fakeApi = ({ packLoads = true }: { readonly packLoads?: boolean } = {}) => {
  const calls: Array<Call> = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    const text = init?.body ? await new Response(init.body).text() : "";
    const body = text ? JSON.parse(text) : undefined;
    calls.push({ method, path: url.pathname, body });
    if (method === "POST" && url.pathname.endsWith("/rooms")) return json(room);
    if (method === "POST" && url.pathname.endsWith("/pack")) {
      if (!packLoads) return json({ _tag: "NotFound", message: "No pack" }, 404);
      return new Response(null, { status: 204 });
    }
    if (method === "PUT" && url.pathname.endsWith("/rooms/ABC123")) {
      return json({ ...room, ...body });
    }
    return json({ _tag: "NotFound", message: "no route" }, 404);
  };
  const registry = AtomRegistry.make({
    initialValues: [
      [
        httpTransportAtom,
        Layer.merge(FetchHttpClient.layer, Layer.succeed(FetchHttpClient.Fetch, fetch)),
      ],
      [sessionConfigAtom, { apiUrl: "http://localhost/api" }],
    ],
  });
  return { calls, registry };
};

describe("playPackAtom", () => {
  it("opens a room for the pack's game, then loads the pack into it", async () => {
    const { calls, registry } = fakeApi();
    const pack = storedPack("pack-1", quiz) as Pack;

    registry.mount(playPackAtom);
    registry.set(playPackAtom, { pack });
    const opened = await Effect.runPromise(
      AtomRegistry.getResult(registry, playPackAtom, { suspendOnWaiting: true }),
    );

    expect(opened.code).toBe("ABC123");
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      "POST /api/rooms",
      "POST /api/rooms/ABC123/pack",
    ]);
    expect(calls[0]?.body).toMatchObject({ name: "Warm-up quiz", mode: "quiz" });
    expect(calls[1]?.body).toEqual({ packId: "pack-1" });
  });

  it("archives the room it made when the pack cannot be loaded, and reports it", async () => {
    const { calls, registry } = fakeApi({ packLoads: false });
    const pack = storedPack("pack-1", quiz) as Pack;

    registry.mount(playPackAtom);
    registry.set(playPackAtom, { pack });
    const exit = await Effect.runPromiseExit(
      AtomRegistry.getResult(registry, playPackAtom, { suspendOnWaiting: true }),
    );

    expect(exit._tag).toBe("Failure");
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      "POST /api/rooms",
      "POST /api/rooms/ABC123/pack",
      "PUT /api/rooms/ABC123",
    ]);
    expect(calls[2]?.body).toEqual({ status: "archived" });
  });
});
