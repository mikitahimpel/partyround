import { Effect } from "effect";
import { Quiz, QuizClient } from "@partyround/game-quiz";
import type { CreatePackPayload } from "@partyround/protocol-library";
import { createPack, startNight, type Account } from "../front-desk";
import { check, during, failWith } from "../playtest-failed";
import type { Seat } from "../seat";
import { everyone, finishGame, gather, startGame, type Table } from "../table";
import { answer, checkScores, phaseIs, viewOf } from "./quiz";

type QuizSeat = Seat<typeof Quiz>;
type GridTable = Table<typeof Quiz>;

// Plain cells wait for every answer; the last one closes on its clock instead, which the room
// Durable Object fires from its alarm. Five seconds is the shortest limit a pack may set.
const OPEN_ENDED_SECONDS = 120;
const CLOCKED_SECONDS = 5;

const cell = (id: string, category: string, points: number, timeLimit: number) => ({
  id,
  question: `${category} for ${points}?`,
  controlType: "single-select" as const,
  options: [
    { id: "right", label: "Right" },
    { id: "wrong", label: "Wrong" },
  ],
  correctAnswers: ["right"],
  difficulty: "easy" as const,
  category,
  points,
  round: 1,
  timeLimit,
});

const GRID_PACK: CreatePackPayload = {
  title: "Playtest topic grid",
  language: "en",
  gameId: "quiz",
  content: {
    questions: [
      cell("space-100", "Space", 100, OPEN_ENDED_SECONDS),
      cell("space-200", "Space", 200, OPEN_ENDED_SECONDS),
      cell("food-100", "Food", 100, OPEN_ENDED_SECONDS),
      cell("food-200", "Food", 200, CLOCKED_SECONDS),
    ],
  },
};

// A correct answer off your own turn earns half the cell (quiz `boardPoints`).
const OFF_TURN_SHARE = 0.5;

const choosing = phaseIs("Choosing");

/** The seat whose turn it is to pick, as the host's phone shows it. */
const chooserOf = (table: GridTable, seats: ReadonlyArray<QuizSeat>) =>
  Effect.gen(function* () {
    yield* table.host.until("the board", choosing);
    const view = viewOf(yield* table.host.room);
    const chooser = view?._tag === "Choosing" ? view.board.chooser : "";
    const seat = seats.find((candidate) => candidate.key.playerId === chooser);
    if (seat === undefined) return yield* failWith(`nobody at the table is chooser ${chooser}`);
    return seat;
  });

const checkBoardOnEveryPhone = (seats: ReadonlyArray<QuizSeat>, chooser: QuizSeat) =>
  Effect.gen(function* () {
    for (const seat of seats) {
      const room = yield* seat.until("the board", choosing);
      const view = viewOf(room);
      if (view === undefined) return yield* failWith(`${seat.name} has no board`);
      const model = QuizClient.project(view, { viewer: seat.key.playerId, seats: room.seats });
      const myTurn = seat === chooser;
      yield* check(
        model.board?.isMyTurn === myTurn,
        `${seat.name}'s phone says isMyTurn=${model.board?.isMyTurn}, expected ${myTurn}`,
      );
      yield* check(
        model.board?.chooserName === chooser.name,
        `${seat.name} names the wrong chooser`,
      );
    }
  });

/** An open cell reaches every phone and the TV, the given players answer, and it closes. */
const answerCell = (
  table: GridTable,
  seats: ReadonlyArray<QuizSeat>,
  questionId: string,
  answers: ReadonlyArray<readonly [QuizSeat, boolean]>,
) =>
  Effect.gen(function* () {
    for (const seat of seats) {
      yield* seat.until(`cell ${questionId} open`, phaseIs("Answering", questionId));
    }
    yield* table.screen.until(`cell ${questionId} open`, (view) =>
      phaseIs("Answering", questionId)(view.room),
    );
    for (const [seat, right] of answers) yield* answer(seat, questionId, right);
    for (const seat of seats) {
      yield* seat.until(`cell ${questionId} closed`, phaseIs("Revealed", questionId));
    }
    // The host holds the button down: a playtest does not wait out the time players get to read.
    yield* table.host.play({ _tag: "NextQuestion", early: true });
  });

/** The chooser opens a cell, the given players answer, and the question closes. */
const playCell = (
  table: GridTable,
  seats: ReadonlyArray<QuizSeat>,
  questionId: string,
  answers: ReadonlyArray<readonly [QuizSeat, boolean]>,
) =>
  Effect.gen(function* () {
    const chooser = yield* chooserOf(table, seats);
    yield* checkBoardOnEveryPhone(seats, chooser);
    yield* chooser.play({ _tag: "PickCell", questionId });
    yield* answerCell(table, seats, questionId, answers);
    return chooser;
  });

/** The side on turn once the last cell opened by itself, as the host's phone shows it. */
const openedFor = (table: GridTable, seats: ReadonlyArray<QuizSeat>, questionId: string) =>
  Effect.gen(function* () {
    const room = yield* table.host.until(
      `cell ${questionId} open`,
      phaseIs("Answering", questionId),
    );
    const view = viewOf(room);
    const chooser = view?._tag === "Answering" ? (view.board?.chooser ?? "") : "";
    const seat = seats.find((candidate) => candidate.key.playerId === chooser);
    if (seat === undefined) return yield* failWith(`nobody at the table is chooser ${chooser}`);
    return seat;
  });

const award = (scores: Map<QuizSeat, number>, seat: QuizSeat, points: number) =>
  scores.set(seat, (scores.get(seat) ?? 0) + points);

/**
 * «Сетка тем»: a host and two guests play a 2×2 topic grid started from a game night, taking
 * turns to pick; the last cell opens without a pick and closes on its clock with two players
 * silent.
 */
export const playQuizGrid = (host: Account) =>
  Effect.gen(function* () {
    const pack = yield* createPack(host, GRID_PACK);
    const room = yield* startNight(host, {
      title: "Playtest grid night",
      rounds: [{ gameId: "quiz", packId: pack.id, settings: { topicGrid: true } }],
    });
    const table = yield* gather(Quiz, host, room, ["Ari", "Bo"]);
    const seats = everyone(table);
    yield* startGame(table);
    yield* table.screen.until("the board", (view) => choosing(view.room));

    const first = yield* chooserOf(table, seats);
    const waiting = seats.find((seat) => seat !== first);
    if (waiting === undefined) return yield* failWith("the grid needs a second player");
    const refusal = yield* waiting.playRefused({ _tag: "PickCell", questionId: "space-100" });
    yield* check(refusal === "NotYourTurn", `an out-of-turn pick was refused with ${refusal}`);

    const scores = new Map<QuizSeat, number>();
    const everyoneRight = seats.map((seat) => [seat, true] as const);
    const c1 = yield* playCell(table, seats, "space-100", everyoneRight);
    for (const seat of seats) award(scores, seat, seat === c1 ? 100 : 100 * OFF_TURN_SHARE);

    const c2 = yield* chooserOf(table, seats);
    const onlyChooser = seats.map((seat) => [seat, seat === c2] as const);
    yield* playCell(table, seats, "food-100", onlyChooser);
    award(scores, c2, 100);

    const c3 = yield* playCell(table, seats, "space-200", everyoneRight);
    for (const seat of seats) award(scores, seat, seat === c3 ? 200 : 200 * OFF_TURN_SHARE);
    yield* check(new Set([c1, c2, c3]).size === seats.length, "every side should pick in turn");

    // The last cell is no choice: it opens by itself on the first side's turn. Only that side
    // answers and the clock closes the cell.
    const c4 = yield* openedFor(table, seats, "food-200");
    yield* check(c4 === c1, `the fourth cell opened for ${c4.name}, expected ${c1.name}`);
    yield* answerCell(table, seats, "food-200", [[c1, true]]);
    award(scores, c1, 200);

    for (const seat of seats) yield* seat.until("the round's end", phaseIs("RoundOver"));
    yield* finishGame(table);
    const expected = Object.fromEntries(seats.map((seat) => [seat.name, scores.get(seat) ?? 0]));
    yield* checkScores(seats, expected);
    return { roomCode: room.code };
  }).pipe(during("playing a topic grid"));
