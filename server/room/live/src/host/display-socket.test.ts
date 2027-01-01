import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";
import { START_COUNTDOWN_MS } from "@partyround/game-sdk";
import { connectDisplay, DISPLAY_REVOKED_MESSAGE } from "./display-socket";
import { shouldMarkPlayerDisconnected, Viewer } from "./room-connections";
import { makeRoomHost, room, runIn } from "./room-host.test-support";
import { RoomStore } from "./room-store";
import { readAttachment, viewerOf } from "./socket-attachment";
import { connect, fireDueTimers, receive } from "./ws-handler";

const ROOM = room();
const opening = { mode: ROOM.mode, settings: ROOM.settings };
const admission = { ownerId: "ana", roomStatus: ROOM.status, maxPlayers: ROOM.maxPlayers };
const TV = "tv";
const ROLES = { ana: "Cleopatra", ben: "Napoleon" } as const;

const arrive = (playerId: string) =>
  connect(opening, { playerId, name: playerId.toUpperCase(), ...admission });
const send = (playerId: string, message: unknown) => receive(playerId, JSON.stringify(message));
const roomCommand = (command: string) => ({ _tag: "Room", command: { _tag: command } });
const game = (action: unknown) => ({ _tag: "Game", action });

const startAndWrite = Effect.gen(function* () {
  yield* arrive("ana");
  yield* arrive("ben");
  yield* send("ana", roomCommand("Ready"));
  yield* send("ben", roomCommand("Ready"));
  yield* send("ana", roomCommand("Start"));
  yield* TestClock.adjust(START_COUNTDOWN_MS);
  yield* fireDueTimers();
  yield* send("ana", game({ _tag: "WriteRole", name: ROLES.ana }));
  yield* send("ben", game({ _tag: "WriteRole", name: ROLES.ben }));
});

const seatCount = Effect.gen(function* () {
  const store = yield* RoomStore;
  const stored = yield* store.load();
  return Option.match(stored, {
    onNone: () => 0,
    onSome: (stored) => stored.record.room.seats.length,
  });
});

describe("display connections", () => {
  it("sends a display the public snapshot only, never a written role or an event", async () => {
    const host = makeRoomHost(["ana", "ben"], [TV]);
    await runIn(host.layer, startAndWrite);
    const messages = host.outbox.get(TV) ?? [];
    const wire = JSON.stringify(messages);
    expect(messages.length).toBeGreaterThan(0);
    expect(messages.every((message) => (message as { _tag: string })._tag === "Snapshot")).toBe(
      true,
    );
    expect(wire).not.toContain(ROLES.ana);
    expect(wire).not.toContain(ROLES.ben);
    expect(messages.at(-1)).toMatchObject({
      view: { room: { _tag: "Playing", game: { _tag: "Guessing" } } },
    });
  });

  it("still shows players the roles of the others", async () => {
    const host = makeRoomHost(["ana", "ben"], [TV]);
    await runIn(host.layer, startAndWrite);
    expect(JSON.stringify(host.outbox.get("ana"))).toContain(ROLES.ana);
  });

  it("shows the countdown deadline as the display's timer", async () => {
    const host = makeRoomHost(["ana", "ben"], [TV]);
    const program = Effect.gen(function* () {
      yield* arrive("ana");
      yield* arrive("ben");
      yield* send("ana", roomCommand("Ready"));
      yield* send("ben", roomCommand("Ready"));
      yield* send("ana", roomCommand("Start"));
    });
    await runIn(host.layer, program);
    expect(host.outbox.get(TV)?.at(-1)).toMatchObject({
      view: { room: { _tag: "Starting" }, timerEndsAt: START_COUNTDOWN_MS },
    });
  });

  it("answers a connecting display with a snapshot and gives it no seat", async () => {
    const host = makeRoomHost([], [TV]);
    const program = Effect.gen(function* () {
      const messages = yield* connectDisplay(opening, 1);
      return { messages: messages.map((message) => JSON.parse(message)), seats: yield* seatCount };
    });
    const { messages, seats } = await runIn(host.layer, program);
    expect(messages).toEqual([
      { _tag: "Snapshot", view: { room: { _tag: "Lobby", seats: [] }, timerEndsAt: null } },
    ]);
    expect(seats).toBe(0);
  });

  it("answers a display of protocol 2 with the room beside the game's snapshot", async () => {
    const host = makeRoomHost(["ana"], [TV]);
    const messages = await runIn(
      host.layer,
      Effect.gen(function* () {
        yield* arrive("ana");
        return yield* connectDisplay(opening, 2);
      }),
    );
    expect(messages.map((message) => JSON.parse(message)._tag)).toEqual(["Snapshot", "Room"]);
    expect(JSON.parse(messages[1]!)).toMatchObject({
      room: {
        members: [{ playerId: "ana", role: "host", presence: "online" }],
        game: { gameId: "who-am-i", phase: "Lobby" },
      },
    });
  });

  it("encodes the revocation notice", () => {
    expect(JSON.parse(DISPLAY_REVOKED_MESSAGE)).toEqual({ _tag: "Revoked" });
  });
});

describe("socket attachments", () => {
  it("reads player and display attachments and refuses anything else", () => {
    const display = { _tag: "Display", displayId: TV, connectionId: "c1" };
    const decoded = readAttachment(display);
    expect(Option.map(decoded, viewerOf)).toEqual(Option.some(Viewer.Display({ displayId: TV })));
    expect(Option.isNone(readAttachment({ userId: "ana", connectionId: "c2" }))).toBe(true);
  });

  it("does not count a display as the player's other connection", () => {
    const lastConnection = shouldMarkPlayerDisconnected({
      playerId: "ana",
      closingConnectionId: "ana-1",
      openConnections: [{ viewer: Viewer.Display({ displayId: "ana" }), connectionId: "tv-1" }],
    });
    expect(lastConnection).toBe(true);
  });
});
