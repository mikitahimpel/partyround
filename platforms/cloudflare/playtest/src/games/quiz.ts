import { Effect } from "effect";
import { Quiz, QuizClient, type QuizView } from "@partyround/game-quiz";
import type { RoomState } from "@partyround/game-sdk";
import { NOBODY } from "@partyround/game-sdk/screen";
import type { CreatePackPayload } from "@partyround/protocol-library";
import {
  archiveRoom,
  savedStatusBecomes,
  createPack,
  deletePack,
  loadPack,
  openRoom,
  type Account,
} from "../front-desk";
import { check, during, failWith } from "../playtest-failed";
import { sit, type Seat } from "../seat";
import { everyone, finishGame, gameOf, gather, startGame, type Table } from "../table";

type QuizSeat = Seat<typeof Quiz>;
type QuizTable = Table<typeof Quiz>;

// Long enough that no question closes on its clock: every one closes on the last answer.
const TIME_LIMIT_SECONDS = 120;
const POINTS = 10;

const question = (id: string, text: string, right: string, wrong: string) => ({
  id,
  question: text,
  controlType: "single-select" as const,
  options: [
    { id: "right", label: right },
    { id: "wrong", label: wrong },
  ],
  correctAnswers: ["right"],
  difficulty: "easy" as const,
  timeLimit: TIME_LIMIT_SECONDS,
  points: POINTS,
});

export const QUIZ_PACK: CreatePackPayload = {
  title: "Playtest quiz",
  language: "en",
  gameId: "quiz",
  content: {
    questions: [
      question("sky", "What colour is a clear sky?", "Blue", "Green"),
      question("legs", "How many legs has a spider?", "Eight", "Six"),
      question("ice", "What is ice made of?", "Water", "Sand"),
    ],
  },
};

export const viewOf = (room: RoomState<QuizView>) => gameOf<typeof Quiz>(room);

export const phaseIs =
  (phase: QuizView["_tag"], questionId?: string) =>
  (room: RoomState<QuizView>): boolean => {
    const view = viewOf(room);
    if (view === undefined || view._tag !== phase) return false;
    if (questionId === undefined) return true;
    if (view._tag !== "Answering" && view._tag !== "Revealed") return false;
    return [...view.questions].sort(byPosition)[view.index]?.id === questionId;
  };

const byPosition = (left: { position?: number }, right: { position?: number }) =>
  (left.position ?? 0) - (right.position ?? 0);

export const answer = (seat: QuizSeat, questionId: string, right: boolean) =>
  seat.play({
    _tag: "SubmitAnswer",
    questionId,
    selectedOptionIds: [right ? "right" : "wrong"],
  });

// A phone never learns an answer before the question closes, and never sees another player's
// choice while it is open.
const checkQuestionIsSealed = (seat: QuizSeat, questionId: string) =>
  Effect.gen(function* () {
    const view = viewOf(yield* seat.room);
    const open = view?._tag === "Answering" ? view.questions[view.index] : undefined;
    yield* check(open !== undefined && !("correctAnswers" in open), `${seat.name} sees the answer`);
    const othersChoices = (view?._tag === "Answering" ? view.answers : []).filter(
      (given) => given.questionId === questionId && given.userId !== seat.key.playerId,
    );
    const leaked = othersChoices.some((given) => given.selectedOptionIds !== undefined);
    yield* check(!leaked, `${seat.name} sees another player's choice before the reveal`);
  });

const checkRevealed = (table: QuizTable, seats: ReadonlyArray<QuizSeat>, questionId: string) =>
  Effect.gen(function* () {
    for (const seat of seats) {
      const room = yield* seat.until(
        `the answer to ${questionId}`,
        phaseIs("Revealed", questionId),
      );
      const view = viewOf(room);
      const accepted = view?._tag === "Revealed" ? view.reveal.accepted : [];
      yield* check(accepted.join() === "right", `${seat.name} was shown ${accepted.join()}`);
    }
    yield* table.screen.until(`the answer to ${questionId}`, (shown) =>
      phaseIs("Revealed", questionId)(shown.room),
    );
  });

const nextQuestion = (table: QuizTable, seats: ReadonlyArray<QuizSeat>, questionId: string) =>
  Effect.gen(function* () {
    // The host holds the button down: a playtest does not wait out the time players get to read.
    yield* table.host.play({ _tag: "NextQuestion", early: true });
    for (const seat of seats) {
      yield* seat.until(`question ${questionId}`, phaseIs("Answering", questionId));
    }
    yield* table.screen.until(`question ${questionId}`, (shown) =>
      phaseIs("Answering", questionId)(shown.room),
    );
  });

const scoresByName = (view: QuizView, viewer: string, seats: RoomState<QuizView>["seats"]) =>
  Object.fromEntries(
    QuizClient.project(view, { viewer, seats }).scores.map((score) => [score.name, score.score]),
  );

/** Every phone's scoreboard, as the quiz screen draws it from that phone's own view. */
export const checkScores = (seats: ReadonlyArray<QuizSeat>, expected: Record<string, number>) =>
  Effect.gen(function* () {
    for (const seat of seats) {
      const room = yield* seat.room;
      const view = viewOf(room);
      if (view === undefined) return yield* failWith(`${seat.name} has no game to score`);
      const scores = scoresByName(view, seat.key.playerId, room.seats);
      yield* check(
        JSON.stringify(scores) === JSON.stringify(expected),
        `${seat.name} sees scores ${JSON.stringify(scores)}, expected ${JSON.stringify(expected)}`,
      );
    }
  });

/** The TV's standings, as the big screen draws them from the public view. */
const checkScreenScores = (table: QuizTable, expected: Record<string, number>) =>
  table.screen.until(`scores ${JSON.stringify(expected)}`, (shown) => {
    const view = viewOf(shown.room);
    if (view === undefined) return false;
    const scores = scoresByName(view, NOBODY, shown.room.seats);
    return JSON.stringify(scores) === JSON.stringify(expected);
  });

export const isOnline = (name: string, online: boolean) => (room: RoomState<QuizView>) =>
  room.seats.some(
    (seat) => seat.name === name && seat.presence === (online ? "online" : "offline"),
  );

// The host's library and room list keep nothing of a playthrough, even one that failed: the pack
// is deleted and the room archived once the table has left. A cleanup that fails is only logged,
// so it never hides the playthrough's own result.
const cleanUpAfter = (host: Account, roomCode: string, packId: string) =>
  Effect.addFinalizer(() =>
    Effect.all([archiveRoom(host, roomCode), deletePack(host, packId)], { discard: true }).pipe(
      Effect.catch((error) => Effect.logWarning(`Playtest cleanup failed: ${error.message}`)),
    ),
  );

/**
 * A host and three guests play a three-question quiz from a pack, with the TV paired. One guest
 * loses their connection during the second question and comes back after it closed.
 */
export const playQuiz = (host: Account) =>
  Effect.gen(function* () {
    const room = yield* openRoom(host, {
      name: "Playtest quiz",
      mode: "quiz",
      settings: { maxPlayers: 6 },
    });
    const pack = yield* createPack(host, QUIZ_PACK);
    yield* cleanUpAfter(host, room.code, pack.id);
    yield* loadPack(host, room.code, pack.id);
    const table = yield* gather(Quiz, host, room, ["Ari", "Bo", "Cy"]);
    const [ari, bo, cy] = table.guests;
    if (ari === undefined || bo === undefined || cy === undefined) {
      return yield* failWith("three guests should be seated");
    }
    const hana = table.host;
    // The host's saved rooms list follows the room: its lobby, the game on, the game over.
    yield* savedStatusBecomes(host, room.code, "open");
    yield* startGame(table);
    yield* savedStatusBecomes(host, room.code, "active");

    // Question one: everyone answers; the last answer closes it.
    for (const seat of everyone(table)) {
      yield* seat.until("the first question", phaseIs("Answering", "sky"));
    }
    yield* answer(ari, "sky", true);
    yield* checkQuestionIsSealed(bo, "sky");
    yield* answer(hana, "sky", true);
    yield* answer(bo, "sky", false);
    const refusal = yield* ari.playRefused({
      _tag: "SubmitAnswer",
      questionId: "sky",
      selectedOptionIds: ["wrong"],
    });
    yield* check(refusal === "AlreadyDone", `a second answer was refused with ${refusal}`);
    yield* answer(cy, "sky", true);
    yield* checkRevealed(table, everyone(table), "sky");
    yield* checkScores(everyone(table), { [hana.name]: 10, Ari: 10, Bo: 0, Cy: 10 });

    // Question two: Cy drops; the question waits only for the players still connected.
    yield* nextQuestion(table, everyone(table), "legs");
    yield* cy.drop;
    yield* hana.until("Cy offline", isOnline("Cy", false));
    yield* answer(hana, "legs", false);
    yield* answer(ari, "legs", true);
    yield* answer(bo, "legs", true);
    const present = [hana, ari, bo];
    yield* checkRevealed(table, present, "legs");

    // Cy reloads the page and is back in the room as it stands, with their score kept.
    const cyBack = yield* sit(Quiz, cy.name, cy.key);
    yield* hana.until("Cy back online", isOnline("Cy", true));
    const players = [hana, ari, bo, cyBack];
    yield* checkRevealed(table, players, "legs");
    yield* checkScores(players, { [hana.name]: 10, Ari: 20, Bo: 10, Cy: 10 });

    // Question three: Cy plays again.
    yield* nextQuestion(table, players, "ice");
    yield* answer(cyBack, "ice", true);
    yield* answer(hana, "ice", true);
    yield* answer(ari, "ice", true);
    yield* answer(bo, "ice", false);
    yield* checkRevealed(table, players, "ice");
    yield* hana.play({ _tag: "NextQuestion", early: true });
    for (const seat of players) yield* seat.until("the round's end", phaseIs("RoundOver"));
    yield* table.screen.until("the round's end", (shown) => phaseIs("RoundOver")(shown.room));
    const totals = { [hana.name]: 20, Ari: 30, Bo: 10, Cy: 20 };
    yield* checkScores(players, totals);

    // The host opens a next round and then ends the game: the points so far are kept.
    yield* hana.play({ _tag: "NextRound", early: true });
    for (const seat of players) yield* seat.until("the next round", phaseIs("Planning"));
    yield* checkScores(players, totals);

    const final = { ...table, guests: [ari, bo, cyBack] };
    yield* finishGame(final);
    yield* savedStatusBecomes(host, room.code, "completed");
    yield* checkScores(players, totals);
    yield* checkScreenScores(table, totals);
    return { roomCode: room.code };
  }).pipe(during("playing a quiz"));
