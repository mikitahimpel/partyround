import { describe, expect, it } from "@effect/vitest";
import { ConnectionState } from "@partyround/client-session";

import { quizBigScreen } from "@partyround/game-quiz";
import { gameStageOf, RoomStage } from "../tv-screen.ts";
import { HeaderSide, roomHeaderOf } from "./room-header-model.ts";

const room = {
  name: "Friday night",
  code: "ABCD",
  joinUrl: "https://p.test/join/ABCD",
  gameTitle: { en: "Quiz", ru: "Викторина" },
  mode: "quiz" as const,
  seatLimit: 8,
  hostPresents: false,
};
const open = ConnectionState.Open();
const game = gameStageOf("quiz", quizBigScreen, { _tag: "Planning", round: 1, teams: [] });
const playing = RoomStage.Playing({ seats: [], game, timerEndsAt: null });
const eyebrowOf = () => "Round 1";

describe("roomHeaderOf", () => {
  it("brands the lobby and names the game and room on the right", () => {
    const header = roomHeaderOf(room, open, RoomStage.Lobby({ seats: [] }), eyebrowOf, "en");
    expect(header.left).toEqual(HeaderSide.Brand());
    expect(header.right).toEqual(HeaderSide.Game({ label: "Quiz · Friday night", mode: "quiz" }));
  });

  it("labels a game stage with the game's eyebrow and keeps the join code", () => {
    const header = roomHeaderOf(room, open, playing, eyebrowOf, "en");
    expect(header.left).toEqual(HeaderSide.Game({ label: "Quiz · Round 1", mode: "quiz" }));
    expect(header.right).toEqual(HeaderSide.Join({ label: "Join with", code: "ABCD" }));
  });

  it("asks late arrivals to join in the screen's language", () => {
    const header = roomHeaderOf(room, open, playing, eyebrowOf, "ru");
    expect(header.right).toEqual(HeaderSide.Join({ label: "Вход по коду", code: "ABCD" }));
  });

  it("shows a dropped connection in place of the join code", () => {
    const reconnecting = ConnectionState.Reconnecting({ attempt: 2 });
    const header = roomHeaderOf(room, reconnecting, playing, eyebrowOf, "en");
    expect(header.right).toEqual(HeaderSide.Label({ label: "Reconnecting…", dot: "warning" }));
  });

  it("names the game in the screen's language", () => {
    const header = roomHeaderOf(room, open, RoomStage.Lobby({ seats: [] }), eyebrowOf, "ru");
    expect(header.right).toEqual(
      HeaderSide.Game({ label: "Викторина · Friday night", mode: "quiz" }),
    );
  });
});
