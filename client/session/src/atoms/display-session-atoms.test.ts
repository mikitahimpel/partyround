import { Layer } from "effect";
import { AtomRegistry } from "effect/reactivity";
import { describe, expect, it } from "vitest";
import type { DisplayView } from "@partyround/game-sdk";
import type { WhoAmIView } from "@partyround/game-who-am-i";
import { ConnectionState } from "../connection/connection-state";
import { DisplayKey } from "../display/display-credentials";
import { DisplayScreen } from "../display/display-session-state";
import { DisplaySocket } from "../socket/display-socket";
import { makeFakeSockets } from "../socket/fake-websocket.test-support";
import { SessionConfig } from "../socket/session-config";
import { displayRuntime } from "./display-runtime";
import { WhoAmI } from "@partyround/game-who-am-i";
import { makeDisplaySessionAtoms } from "./display-session-atoms";

const whoAmIDisplay = makeDisplaySessionAtoms(WhoAmI);

const key = new DisplayKey({ roomCode: "ABC", displayId: "d-1", token: "s3cret" });
const guessing: DisplayView<WhoAmIView> = {
  room: {
    _tag: "Playing",
    seats: [{ playerId: "ana", name: "Ana", role: "host", presence: "online", readiness: "ready" }],
    game: {
      _tag: "Guessing",
      round: 1,
      turn: 0,
      roles: [
        { createdBy: "ben", createdTo: "ana", name: null, position: 0, round: 1, isGuessed: false },
      ],
    },
  },
  timerEndsAt: 90_000,
};

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const setup = () => {
  const fakes = makeFakeSockets();
  const config = Layer.succeed(SessionConfig, { apiUrl: "https://party.test/api" });
  const layer = DisplaySocket.layer.pipe(Layer.provide(Layer.merge(fakes.layer, config)));
  const registry = AtomRegistry.make({ initialValues: [[displayRuntime.layer, layer]] });
  return { fakes, registry };
};

describe("display session atoms", () => {
  it("dials the display socket and shows the room's public view", async () => {
    const { fakes, registry } = setup();
    const release = registry.mount(whoAmIDisplay.screen(key));
    await flush();
    expect(fakes.latest().url).toBe(
      "wss://party.test/api/ws/room/ABC/display?displayId=d-1&token=s3cret&v=2",
    );
    fakes.latest().open();
    fakes.latest().receive(JSON.stringify({ _tag: "Snapshot", view: guessing }));
    await flush();
    expect(registry.get(whoAmIDisplay.screen(key))).toEqual(
      DisplayScreen.Showing({ view: guessing }),
    );
    expect(registry.get(whoAmIDisplay.connection(key))).toEqual(ConnectionState.Open());
    release();
  });

  it("stops reading after a revoke, so the socket closes and is not dialled again", async () => {
    const { fakes, registry } = setup();
    const release = registry.mount(whoAmIDisplay.screen(key));
    await flush();
    fakes.latest().open();
    fakes.latest().receive(JSON.stringify({ _tag: "Revoked" }));
    await flush();
    expect(registry.get(whoAmIDisplay.screen(key))).toEqual(DisplayScreen.Revoked());
    expect(fakes.latest().readyState).toBe(WebSocket.CLOSED);
    expect(fakes.sockets).toHaveLength(1);
    release();
  });
});
