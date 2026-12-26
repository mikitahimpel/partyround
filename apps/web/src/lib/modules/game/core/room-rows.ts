import { Schema } from "effect";
import { onlineSeats, type Seat } from "@partyround/game-core";
import { QuizView } from "@partyround/game-quiz";
import { WhoAmIView } from "@partyround/game-who-am-i";
import type {
  Game,
  GameModeId,
  Player,
  PublicQuizAnswer,
  PublicQuizQuestion,
  QuizTeam,
  Role,
} from "@partyround/schema";
import type { RoomSnapshot } from "$lib/core";

// The game screens still read per-entity collections; these rows are what a snapshot projects to.
export type RoomRows = {
  readonly game: Game;
  readonly players: ReadonlyArray<Player>;
  readonly roles: ReadonlyArray<Role>;
  readonly questions: ReadonlyArray<PublicQuizQuestion>;
  readonly answers: ReadonlyArray<PublicQuizAnswer>;
  readonly teams: ReadonlyArray<QuizTeam>;
};

type GameRows = Omit<RoomRows, "players">;

const noGameRows = (status: Game["status"]): GameRows => ({
  game: { status, activeRound: null, activeRolePosition: null },
  roles: [],
  questions: [],
  answers: [],
  teams: [],
});

const toPlayer = (seat: Seat): Player => ({
  userId: seat.playerId,
  displayName: seat.name,
  isAdmin: seat.role === "host",
  status: seat.readiness === "ready" ? "ready" : "not-ready",
});

const isWhoAmIView = Schema.is(WhoAmIView);
const isQuizView = Schema.is(QuizView);

const whoAmIRows = (view: WhoAmIView): GameRows => {
  const status = WhoAmIView.match(view, {
    Writing: () => "planning" as const,
    Guessing: () => "playing" as const,
    RoundOver: () => "round-ended" as const,
  });
  const activeRolePosition = view._tag === "Guessing" ? view.turn : null;
  return {
    ...noGameRows(status),
    game: { status, activeRound: view.round, activeRolePosition },
    roles: view.roles,
  };
};

const quizRows = (view: QuizView): GameRows => {
  const status = QuizView.match(view, {
    Planning: () => "planning" as const,
    Answering: () => "playing" as const,
    RoundOver: () => "round-ended" as const,
  });
  const activeRolePosition = view._tag === "Answering" ? view.index : null;
  const questionRows = view._tag === "Planning" ? noGameRows(status) : view;
  return {
    game: { status, activeRound: view.round, activeRolePosition },
    roles: [],
    questions: questionRows.questions,
    answers: questionRows.answers,
    teams: view.teams,
  };
};

const gameRows = (mode: GameModeId, view: unknown): GameRows => {
  if (mode === "who-am-i" && isWhoAmIView(view)) return whoAmIRows(view);
  if (mode === "quiz" && isQuizView(view)) return quizRows(view);
  return noGameRows("waiting");
};

const finishedRows = (rows: GameRows): GameRows => ({
  ...rows,
  game: { ...rows.game, status: "finished" },
});

export const toRoomRows = (mode: GameModeId, room: RoomSnapshot): RoomRows => {
  const players = onlineSeats(room.seats).map(toPlayer);
  if (room._tag === "Lobby") return { players, ...noGameRows("waiting") };
  if (room._tag === "Starting") return { players, ...noGameRows("starting") };
  const rows = gameRows(mode, room.game);
  return { players, ...(room._tag === "Finished" ? finishedRows(rows) : rows) };
};
