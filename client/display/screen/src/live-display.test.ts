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
import { BoardView, builtInSet, summarizeSet } from "@partyround/game-board";
import type { Room } from "@partyround/schema";
import { demoSeats } from "@partyround/display-model";

import { linksOf } from "./links.ts";
import { makeLiveScreenAtom } from "./live-display.ts";
import { displayedGames } from "./games.ts";

const liveScreenAtom = makeLiveScreenAtom(linksOf("https://p.test"));

const display = { displayId: "d-1", token: "s3cret" };
const paired = PairingState.Paired({ display, roomCode: "ABCD" });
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
const choosing = BoardView.cases.Setup.make({ set: summarizeSet(builtInSet("en")) });

const screenWith = (initialValues: Iterable<readonly [never, unknown]>) => {
  const registry = AtomRegistry.make({ initialValues });
  const release = registry.mount(liveScreenAtom);
  const screen = registry.get(liveScreenAtom);
  release();
  registry.dispose();
  return screen;
};

describe("live display", () => {
  it("shows the pairing code the pairing loop holds", () => {
    const unpaired = PairingState.Unpaired({ display, code: "K7Q2", expiresAt: 1 });
    const screen = screenWith([[displayPairingAtom as never, unpaired]]);
    expect(screen._tag).toBe("Pairing");
  });

  it("opens the paired room's game through its own display session", () => {
    const session = {
      connection: ConnectionState.Open(),
      screen: SessionScreen.Showing({
        view: { room: { _tag: "Playing", seats: demoSeats, game: choosing }, timerEndsAt: null },
      }),
      lobby: Option.none(),
    };
    const screen = screenWith([
      [displayPairingAtom as never, paired],
      [roomAtom("ABCD") as never, AsyncResult.success(room)],
      [displayedGames.board.session(key) as never, session],
    ]);
    expect(screen._tag === "InRoom" && screen.room.gameTitle.en).toBe("Board");
    expect(screen._tag === "InRoom" && screen.stage._tag).toBe("Playing");
  });

  it("says so when the paired room cannot be loaded", () => {
    const screen = screenWith([
      [displayPairingAtom as never, paired],
      [roomAtom("ABCD") as never, AsyncResult.failure(new Error("gone") as never)],
    ]);
    expect(screen._tag).toBe("RoomMissing");
  });
});
