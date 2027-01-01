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
import type { BoardView } from "@partyround/game-board";
import { pressOf } from "@partyround/game-sdk";
import type { Room } from "@partyround/schema";
import { demoSeats } from "@partyround/display-model";

import { displayedGames } from "./games.ts";
import { hostRemoteAtom, playPausePress, preferredControlId, skipPressOf } from "./host-remote.ts";

const display = { displayId: "d-1", token: "s3cret" };
const owner = { name: "Mikita" };
const key = displayKeyOf(display, "ABCD");
const room = {
  id: "r-1",
  code: "ABCD",
  name: "Friday night",
  mode: "board",
  status: "active",
  maxPlayers: 8,
  createdBy: "u-1",
  coverImageUrl: null,
  settings: {},
} as unknown as Room;
const HELD_UNTIL = 50_000;
const revealed = {
  _tag: "Revealed",
  answer: "A fridge",
  heldUntil: HELD_UNTIL,
} as unknown as BoardView;

const showing = (game: BoardView) => ({
  connection: ConnectionState.Open(),
  screen: SessionScreen.Showing({
    view: { room: { _tag: "Playing", seats: demoSeats, game }, timerEndsAt: null },
  }),
});

const remoteWith = (pairing: PairingState) => {
  const registry = AtomRegistry.make({
    initialValues: [
      [displayPairingAtom as never, pairing],
      [roomAtom("ABCD") as never, AsyncResult.success(room)],
      [displayedGames.board.session(key) as never, showing(revealed)],
    ],
  });
  const release = registry.mount(hostRemoteAtom);
  const remote = registry.get(hostRemoteAtom);
  release();
  registry.dispose();
  return remote;
};

describe("the host's remote on a TV", () => {
  it("steers from a TV linked to the host, with the moment's controls", () => {
    const remote = remoteWith(PairingState.Paired({ display, roomCode: "ABCD", owner }));
    expect(remote?.roomCode).toBe("ABCD");
    const ids = remote?.controls.actions.map((control) => control.id);
    expect(ids).toEqual(["continue", "end-game"]);
    expect(remote && preferredControlId(remote.controls)).toBe("continue");
  });

  it("has no remote on a guest TV paired with a code", () => {
    expect(remoteWith(PairingState.Paired({ display, roomCode: "ABCD" }))).toBeNull();
  });

  it("presses the primary step with Play/Pause and asks before ending the game", () => {
    const remote = remoteWith(PairingState.Paired({ display, roomCode: "ABCD", owner }));
    if (remote === null) throw new Error("expected a remote");
    expect(playPausePress(remote.controls, HELD_UNTIL)).toEqual({
      _tag: "Send",
      step: { _tag: "Game", action: { _tag: "Continue" } },
    });
    const end = remote.controls.actions.find((control) => control.id === "end-game");
    if (end === undefined) throw new Error("expected End game");
    expect(pressOf(end)._tag).toBe("Confirm");
  });

  it("presses nothing with Play/Pause while the answer is held; a long press skips the wait", () => {
    const remote = remoteWith(PairingState.Paired({ display, roomCode: "ABCD", owner }));
    if (remote === null) throw new Error("expected a remote");
    expect(playPausePress(remote.controls, HELD_UNTIL - 1)).toBeNull();
    const next = remote.controls.actions.find((control) => control.id === "continue");
    if (next === undefined) throw new Error("expected Continue");
    expect(skipPressOf(next)).toEqual({
      _tag: "Send",
      step: { _tag: "Game", action: { _tag: "Continue", early: true } },
    });
  });
});
