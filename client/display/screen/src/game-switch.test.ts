import { Option } from "effect";
import { describe, expect, it } from "@effect/vitest";
import { AsyncResult, AtomRegistry } from "effect/reactivity";
import {
  ConnectionState,
  displayKeyOf,
  displayPairingAtom,
  DisplayScreen as SessionScreen,
  PairingState,
  roomAtom,
} from "@partyround/client-session";
import type { Room } from "@partyround/schema";

import { gameSwitchAtom } from "./game-switch.ts";
import { displayedGames } from "./games.ts";

const display = { displayId: "d-1", token: "s3cret" };
const paired = PairingState.Paired({ display, roomCode: "ABCD" });
const key = displayKeyOf(display, "ABCD");
const room = { code: "ABCD", name: "Friday night", mode: "quiz", maxPlayers: 8 } as Room;

const switchedTo = (mode: string) => ({
  connection: ConnectionState.Open(),
  screen: SessionScreen.Switched({ mode }),
  lobby: Option.none(),
});

const switchWith = (initialValues: Iterable<readonly [never, unknown]>) => {
  const registry = AtomRegistry.make({ initialValues });
  const release = registry.mount(gameSwitchAtom);
  const change = registry.get(gameSwitchAtom);
  release();
  registry.dispose();
  return change;
};

const pairedRoom = (result: unknown) => [
  [displayPairingAtom as never, paired] as const,
  [roomAtom("ABCD") as never, result] as const,
];

describe("game switch", () => {
  it("reloads the room when the night moves on to another game", () => {
    const change = switchWith([
      ...pairedRoom(AsyncResult.success(room)),
      [displayedGames.quiz.session(key) as never, switchedTo("board")],
    ]);
    expect(change._tag === "Follow" && change.reload).toEqual([roomAtom("ABCD")]);
  });

  it("also redials the display socket for another round of the same game", () => {
    const change = switchWith([
      ...pairedRoom(AsyncResult.success(room)),
      [displayedGames.quiz.session(key) as never, switchedTo("quiz")],
    ]);
    expect(change._tag === "Follow" && change.reload).toHaveLength(2);
  });

  it("waits while the room is already reloading", () => {
    const change = switchWith([
      ...pairedRoom(AsyncResult.success(room, { waiting: true })),
      [displayedGames.quiz.session(key) as never, switchedTo("board")],
    ]);
    expect(change._tag).toBe("Steady");
  });
});
