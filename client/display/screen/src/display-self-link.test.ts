import { describe, expect, it } from "@effect/vitest";
import { Effect, Exit, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { AtomRegistry } from "effect/reactivity";
import { httpTransportAtom, PairingState, sessionConfigAtom } from "@partyround/client-session";

import { selfLinkDisplayAtom } from "./display-self-link.ts";

const ROOM_CODE = "ABCD";
const display = { displayId: "d-1", token: "s3cret" };
const unpaired = PairingState.Unpaired({ display, code: "K7Q2PX", expiresAt: 1 });
const room = {
  id: "r-1",
  code: ROOM_CODE,
  name: "Friday",
  mode: "quiz",
  status: "open",
  maxPlayers: 8,
  createdBy: "host",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
};

// A server that answers the calls a self-link makes, and records them in order.
const fakeServer = (user: { readonly id: string; readonly isGuest: boolean }) => {
  const calls: Array<string> = [];
  const answers: Record<string, unknown> = {
    "GET /api/users/me": { ...user, name: "Mikita", email: null },
    [`GET /api/rooms/${ROOM_CODE}`]: room,
    "POST /api/displays/d-1/link": { code: "P4RT9Z", expiresAt: 1 },
    "POST /api/display-links": { displayId: "d-1", linkedAt: 1, roomCode: null },
    "PUT /api/displays/d-1/room": {
      _tag: "Paired",
      roomCode: ROOM_CODE,
      owner: { name: "Mikita" },
    },
    [`POST /api/rooms/${ROOM_CODE}/displays`]: { displayId: "d-1", pairedAt: 1 },
  };
  const fetchFake: typeof fetch = async (input, init) => {
    const call = `${init?.method ?? "GET"} ${new URL(String(input)).pathname}`;
    calls.push(call);
    return Response.json(answers[call] ?? {}, { status: call in answers ? 200 : 404 });
  };
  const registry = AtomRegistry.make({
    initialValues: [
      [
        httpTransportAtom,
        Layer.merge(FetchHttpClient.layer, Layer.succeed(FetchHttpClient.Fetch, fetchFake)),
      ],
      [sessionConfigAtom, { apiUrl: "http://localhost/api" }],
    ],
  });
  return { calls, registry };
};

const selfLink = async (server: ReturnType<typeof fakeServer>, pairing: PairingState) => {
  const release = server.registry.mount(selfLinkDisplayAtom);
  server.registry.set(selfLinkDisplayAtom, { roomCode: ROOM_CODE, pairing });
  const read = AtomRegistry.getResult(server.registry, selfLinkDisplayAtom, {
    suspendOnWaiting: true,
  });
  const exit = await Effect.runPromiseExit(read);
  release();
  return exit;
};

const tagOf = (exit: Exit.Exit<{ readonly _tag: string }, unknown>) =>
  Exit.isSuccess(exit) ? exit.value._tag : "failed";

describe("a browser display the host opens from their room", () => {
  it("checks the room is the host's before it links anything", async () => {
    const server = fakeServer({ id: "someone-else", isGuest: false });
    expect(tagOf(await selfLink(server, unpaired))).toBe("NotHost");
    expect(server.calls).toEqual(["GET /api/users/me", `GET /api/rooms/${ROOM_CODE}`]);
  });

  it("links a fresh display to the host's account and shows the room on it", async () => {
    const server = fakeServer({ id: "host", isGuest: false });
    expect(tagOf(await selfLink(server, unpaired))).toBe("Linked");
    expect(server.calls.slice(2)).toEqual([
      "POST /api/displays/d-1/link",
      "POST /api/display-links",
      "PUT /api/displays/d-1/room",
    ]);
  });

  it("reuses the link a display already has instead of linking it again", async () => {
    const server = fakeServer({ id: "host", isGuest: false });
    const linked = PairingState.Paired({ display, roomCode: "OTHER", owner: { name: "Mikita" } });
    expect(tagOf(await selfLink(server, linked))).toBe("Linked");
    expect(server.calls.slice(2)).toEqual(["PUT /api/displays/d-1/room"]);
  });

  it("pairs a guest's display by the room code, since a guest can't hold a TV", async () => {
    const server = fakeServer({ id: "host", isGuest: true });
    expect(tagOf(await selfLink(server, unpaired))).toBe("Paired");
    expect(server.calls.slice(2)).toEqual([`POST /api/rooms/${ROOM_CODE}/displays`]);
  });
});
