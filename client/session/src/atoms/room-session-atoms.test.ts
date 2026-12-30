import { Layer } from "effect";
import { AsyncResult, AtomRegistry } from "effect/reactivity";
import { describe, expect, it } from "vitest";
import type { RoomState } from "@partyround/game-sdk";
import type { WhoAmIView } from "@partyround/game-who-am-i";
import { ConnectionState } from "../connection/connection-state";
import { RoomKey } from "../room/room-key";
import { makeFakeSockets } from "../socket/fake-websocket.test-support";
import { RoomSocket } from "../socket/room-socket";
import { SessionConfig } from "../socket/session-config";
import { whoAmISession } from "./room-sessions";
import { sessionRuntime } from "./session-runtime";

const key = new RoomKey({ roomCode: "ABC", mode: "who-am-i", playerId: "ana", token: null });
const writing: RoomState<WhoAmIView> = {
  _tag: "Playing",
  seats: [{ playerId: "ana", name: "Ana", role: "host", presence: "online", readiness: "ready" }],
  game: {
    _tag: "Writing",
    round: 1,
    roles: [
      {
        createdBy: "ana",
        createdTo: "ben",
        name: null,
        position: 0,
        round: 1,
        isGuessed: false,
        written: false,
      },
    ],
  },
};

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const setup = () => {
  const fakes = makeFakeSockets();
  const config = Layer.succeed(SessionConfig, { apiUrl: "http://party.test/api" });
  const layer = RoomSocket.layer.pipe(Layer.provide(Layer.merge(fakes.layer, config)));
  const registry = AtomRegistry.make({ initialValues: [[sessionRuntime.layer, layer]] });
  return { fakes, registry };
};

describe("room session atoms", () => {
  it("projects snapshots into the game's client model", async () => {
    const { fakes, registry } = setup();
    const release = registry.mount(whoAmISession.model(key));
    await flush();
    expect(registry.get(whoAmISession.model(key))).toEqual({ _tag: "Joining" });
    fakes.latest().open();
    fakes.latest().receive(JSON.stringify({ _tag: "Snapshot", room: writing }));
    await flush();
    const model = registry.get(whoAmISession.model(key));
    expect(model._tag === "InRoom" && model.room._tag === "Playing" && model.room.game).toEqual(
      expect.objectContaining({ phase: "Writing", hasWritten: false }),
    );
    expect(registry.get(whoAmISession.connection(key))).toEqual(ConnectionState.Open());
    release();
  });

  it("owns an action's in-flight state until the room answers", async () => {
    const { fakes, registry } = setup();
    const release = registry.mount(whoAmISession.model(key));
    const action = whoAmISession.sendGame(key);
    const releaseAction = registry.mount(action);
    await flush();
    fakes.latest().open();
    await flush();
    registry.set(action, { _tag: "WriteRole", name: "Frida" });
    await flush();
    expect(registry.get(action).waiting).toBe(true);
    const sent = JSON.parse(fakes.latest().sent.at(-1) ?? "{}");
    expect(sent.action._tag).toBe("WriteRole");
    fakes.latest().receive(JSON.stringify({ _tag: "Snapshot", room: writing }));
    await flush();
    expect(registry.get(action).waiting).toBe(true);
    fakes.latest().receive(JSON.stringify({ _tag: "Accepted", requestId: sent.requestId }));
    await flush();
    expect(AsyncResult.isSuccess(registry.get(action))).toBe(true);
    expect(registry.get(action).waiting).toBe(false);
    releaseAction();
    release();
  });

  it("closes the socket once nothing reads the session", async () => {
    const { fakes, registry } = setup();
    const release = registry.mount(whoAmISession.model(key));
    await flush();
    fakes.latest().open();
    await flush();
    release();
    await flush();
    expect(fakes.latest().readyState).toBe(3);
  });
});
