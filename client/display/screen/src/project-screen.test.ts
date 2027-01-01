import { Option } from "effect";
import { describe, expect, it } from "@effect/vitest";
import {
  ConnectionState,
  DisplayScreen as SessionScreen,
  PairingState,
  type DisplaySessionState,
} from "@partyround/client-session";
import type { QuizView } from "@partyround/game-quiz";
import { demoSeats } from "@partyround/display-model";

import type { Room } from "@partyround/schema";
import { linksOf } from "./links.ts";
import { roomCardOf, screenOfPairing, screenOfSession, stageOfRoom } from "./project-screen.ts";
import { quizBigScreen } from "@partyround/game-quiz";
import { gameStageOf, RoomStage, TvScreen } from "./tv-screen.ts";

const display = { displayId: "d-1", token: "s3cret" };
const room = {
  name: "Friday",
  code: "ABCD",
  joinUrl: "https://p.test/join/ABCD",
  gameTitle: { en: "Quiz", ru: "Викторина" },
  mode: "quiz" as const,
  seatLimit: 8,
  hostPresents: false,
};
const planning: QuizView = { _tag: "Planning", round: 1, teams: [] };
const toGame = (view: QuizView) => gameStageOf("quiz", quizBigScreen, view);
const screens = {
  pairUrlOf: (code: string) => `https://p.test/app/pair?code=${code}`,
  paired: () => TvScreen.LoadingRoom(),
};

const sessionShowing = (connection: ConnectionState): DisplaySessionState<QuizView> => ({
  connection,
  screen: SessionScreen.Showing({
    view: { room: { _tag: "Playing", seats: demoSeats, game: planning }, timerEndsAt: 9_000 },
  }),
  lobby: Option.none(),
});

describe("screen projection", () => {
  it("maps each pairing moment to a screen", () => {
    const tags = [
      PairingState.Registering(),
      PairingState.Checking({ display }),
      PairingState.Unpaired({ display, code: "K7Q2", expiresAt: 5 }),
      PairingState.Paired({ display, roomCode: "ABCD" }),
      PairingState.Expired(),
      PairingState.Revoked(),
    ].map((pairing) => screenOfPairing(pairing, screens)._tag);
    expect(tags).toEqual([
      "Starting",
      "Starting",
      "Pairing",
      "LoadingRoom",
      "CodeExpired",
      "Revoked",
    ]);
  });

  it("puts the phone's pairing link on the pairing screen", () => {
    const pairing = PairingState.Unpaired({ display, code: "K7Q2", expiresAt: 5 });
    expect(screenOfPairing(pairing, screens)).toEqual(
      TvScreen.Pairing({
        code: "K7Q2",
        expiresAt: 5,
        pairUrl: "https://p.test/app/pair?code=K7Q2",
      }),
    );
  });

  it("follows the room through its phases with the game's own view", () => {
    expect(stageOfRoom({ _tag: "Lobby", seats: demoSeats }, null, toGame)._tag).toBe("Lobby");
    const playing = stageOfRoom({ _tag: "Playing", seats: demoSeats, game: planning }, 9, toGame);
    if (playing._tag !== "Playing") throw new Error(`expected Playing, got ${playing._tag}`);
    expect(playing).toMatchObject({ seats: demoSeats, timerEndsAt: 9 });
    expect(playing.game).toMatchObject({ mode: "quiz", moment: "Planning" });
    expect(playing.game.show((_, view) => view)).toBe(planning);
  });

  it("keeps the last view while reconnecting and waits before the first snapshot", () => {
    const reconnecting = ConnectionState.Reconnecting({ attempt: 1 });
    const screen = screenOfSession(room, sessionShowing(reconnecting), toGame);
    expect(screen._tag === "InRoom" && screen.stage._tag).toBe("Playing");
    expect(screen._tag === "InRoom" && screen.connection).toEqual(reconnecting);
    const waiting = {
      connection: ConnectionState.Connecting({ attempt: 1 }),
      screen: SessionScreen.Waiting(),
      lobby: Option.none(),
    };
    const first = screenOfSession(room, waiting, toGame);
    expect(first._tag === "InRoom" && first.stage._tag).toBe("Waiting");
  });

  it("leaves the room as soon as the host revokes the TV", () => {
    const revoked = {
      connection: ConnectionState.Open(),
      screen: SessionScreen.Revoked(),
      lobby: Option.none(),
    };
    expect(screenOfSession(room, revoked, toGame)).toEqual(TvScreen.Revoked());
  });

  it("shows the next game coming up once the host moves the room on", () => {
    const switched = {
      connection: ConnectionState.Open(),
      screen: SessionScreen.Switched({ mode: "board" }),
      lobby: Option.none(),
    };
    const screen = screenOfSession(room, switched, toGame);
    expect(screen._tag === "InRoom" && screen.stage._tag).toBe("SwitchingGame");
  });
});

describe("roomCardOf", () => {
  const links = linksOf("https://p.test");
  const title = { en: "Board", ru: "Табло" };
  const stored: Room = {
    id: "r1",
    code: "ABCD",
    name: "Friday",
    mode: "board",
    status: "open",
    maxPlayers: 9,
    createdBy: "u1",
    coverImageUrl: null,
    settings: { maxPlayers: 9, language: "ru" },
  };
  const pack = { packId: "p1", title: "Pub", count: 51, unit: "questions" };

  it("counts a presenting host out of the players' seats", () => {
    expect(roomCardOf(links, stored, title)).toMatchObject({
      seatLimit: 8,
      hostPresents: true,
    });
    const quiz = roomCardOf(links, { ...stored, mode: "quiz" }, title);
    expect(quiz).toMatchObject({ seatLimit: 9, hostPresents: false });
  });

  it("speaks the host's language, whatever language the loaded pack is in", () => {
    expect(roomCardOf(links, stored, title).language).toBe("ru");
    const withPack = {
      ...stored,
      settings: { ...stored.settings, pack: { ...pack, language: "en" as const } },
    };
    expect(roomCardOf(links, withPack, title).language).toBe("ru");
    const unnamed = { ...stored, settings: { maxPlayers: 9 } };
    expect(roomCardOf(links, unnamed, title).language).toBeUndefined();
  });
});
