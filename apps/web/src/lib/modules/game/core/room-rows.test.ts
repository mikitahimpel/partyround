import { describe, expect, it } from "vitest";
import type { Seat } from "@partyround/game-core";
import { toRoomRows } from "./room-rows";

const seats: ReadonlyArray<Seat> = [
  { playerId: "ana", name: "Ana", role: "host", presence: "online", readiness: "ready" },
  { playerId: "ben", name: "Ben", role: "guest", presence: "offline", readiness: "waiting" },
];

const role = {
  createdBy: "ana",
  createdTo: "ben",
  name: null,
  position: 0,
  round: 1,
  isGuessed: false,
};

describe("toRoomRows", () => {
  it("lists online seats as players", () => {
    const rows = toRoomRows("who-am-i", { _tag: "Lobby", seats });
    expect(rows.players).toEqual([
      { userId: "ana", displayName: "Ana", isAdmin: true, status: "ready" },
    ]);
    expect(rows.game.status).toBe("waiting");
  });

  it("marks the countdown as starting", () => {
    const rows = toRoomRows("quiz", { _tag: "Starting", seats, startsAt: 10 });
    expect(rows.game.status).toBe("starting");
  });

  it("maps a Who Am I turn onto the game row", () => {
    const game = { _tag: "Guessing", round: 2, turn: 0, roles: [role] };
    const rows = toRoomRows("who-am-i", { _tag: "Playing", seats, game });
    expect(rows.game).toEqual({ status: "playing", activeRound: 2, activeRolePosition: 0 });
    expect(rows.roles).toEqual([role]);
  });

  it("maps quiz questions, answers and teams", () => {
    const question = {
      id: "q1",
      question: "?",
      controlType: "single-select",
      options: [],
      difficulty: "easy",
    } as const;
    const game = {
      _tag: "Answering",
      round: 1,
      index: 0,
      teams: [{ id: "t1", name: "Owls", playerIds: ["ana"] }],
      questions: [question],
      answers: [{ questionId: "q1", userId: "ana", answeredAt: 3 }],
    };
    const rows = toRoomRows("quiz", { _tag: "Playing", seats, game });
    expect(rows.game.status).toBe("playing");
    expect(rows.questions).toEqual([question]);
    expect(rows.answers).toHaveLength(1);
    expect(rows.teams).toHaveLength(1);
  });

  it("keeps the final game visible once the room finished", () => {
    const game = { _tag: "RoundOver", round: 1, roles: [role] };
    const rows = toRoomRows("who-am-i", { _tag: "Finished", seats, game });
    expect(rows.game.status).toBe("finished");
    expect(rows.roles).toHaveLength(1);
  });
});
