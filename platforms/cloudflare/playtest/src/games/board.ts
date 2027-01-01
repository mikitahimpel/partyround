import { Effect } from "effect";
import { Board, type BoardView } from "@partyround/game-board";
import type { RoomState } from "@partyround/game-sdk";
import type { CreatePackPayload } from "@partyround/protocol-library";
import { createPack, loadPack, openRoom, type Account } from "../front-desk";
import { check, during, failWith } from "../playtest-failed";
import { sit, type Seat } from "../seat";
import { finishGame, gameOf, gather, startGame, type Table } from "../table";

type BoardSeat = Seat<typeof Board>;
type BoardTable = Table<typeof Board>;
type Phase = BoardView["_tag"];

const THEMES = 5;
const ROWS = 5;
const FINAL_ANSWER = "Yes";

// Short questions keep each reading pause near its two-second floor.
const themeOf = (round: number, theme: number) => ({
  title: `Theme ${round}.${theme}`,
  questions: Array.from({ length: ROWS }, (_, row) => ({
    question: `Q${round}.${theme}.${row}?`,
    answer: `A${round}.${theme}.${row}`,
  })),
});

const roundOf = (round: number) => ({
  themes: Array.from({ length: THEMES }, (_, theme) => themeOf(round, theme)),
});

export const BOARD_PACK: CreatePackPayload = {
  title: "Playtest board",
  language: "en",
  gameId: "board",
  content: {
    set: {
      id: "playtest",
      title: "Playtest board",
      locale: "en",
      rounds: [roundOf(1), roundOf(2)],
      final: { theme: "Final", question: "Final?", answer: FINAL_ANSWER },
    },
  },
};

const viewOf = (room: RoomState<BoardView>) => gameOf<typeof Board>(room);

const phaseIs =
  (...phases: ReadonlyArray<Phase>) =>
  (room: RoomState<BoardView>) => {
    const view = viewOf(room);
    return view !== undefined && phases.includes(view._tag);
  };

const inPhase = (seats: ReadonlyArray<BoardSeat>, what: string, ...phases: ReadonlyArray<Phase>) =>
  Effect.forEach(seats, (seat) => seat.until(what, phaseIs(...phases)), { discard: true });

const currentView = (seat: BoardSeat) => seat.room.pipe(Effect.map(viewOf));

const scoresOf = (view: BoardView | undefined): Record<string, number> =>
  view !== undefined && "scores" in view
    ? Object.fromEntries(view.scores.map((score) => [score.playerId, score.points]))
    : {};

const checkScores = (
  seats: ReadonlyArray<BoardSeat>,
  expected: ReadonlyArray<readonly [BoardSeat, number]>,
) =>
  Effect.gen(function* () {
    const wanted = Object.fromEntries(
      expected.map(([seat, points]) => [seat.key.playerId, points]),
    );
    for (const seat of seats) {
      const scores = scoresOf(yield* currentView(seat));
      const matches = expected.every(
        ([player]) => scores[player.key.playerId] === wanted[player.key.playerId],
      );
      yield* check(matches, `${seat.name} sees scores ${JSON.stringify(scores)}`);
    }
  });

const chooserOf = (table: BoardTable, contestants: ReadonlyArray<BoardSeat>) =>
  Effect.gen(function* () {
    yield* table.host.until("the board", phaseIs("Picking"));
    const view = yield* currentView(table.host);
    const chooserId = view !== undefined && "chooserId" in view ? view.chooserId : "";
    const chooser = contestants.find((seat) => seat.key.playerId === chooserId);
    if (chooser === undefined) return yield* failWith(`no contestant is chooser ${chooserId}`);
    return chooser;
  });

// Until the answer is revealed only the host, who judges, may read it.
const checkAnswerSealed = (table: BoardTable, contestants: ReadonlyArray<BoardSeat>) =>
  Effect.gen(function* () {
    const hostView = yield* currentView(table.host);
    yield* check(hostView !== undefined && "answer" in hostView, "the host cannot read the answer");
    for (const seat of contestants) {
      const view = yield* currentView(seat);
      yield* check(view !== undefined && !("answer" in view), `${seat.name} can read the answer`);
    }
  });

const pick = (chooser: BoardSeat, seats: ReadonlyArray<BoardSeat>, theme: number, row: number) =>
  Effect.gen(function* () {
    yield* chooser.play({ _tag: "PickCell", theme, row });
    yield* inPhase(seats, "the question read out", "Reading", "Buzzing");
  });

const buzzIn = (table: BoardTable, seat: BoardSeat) =>
  Effect.gen(function* () {
    yield* seat.until("the buzzers open", phaseIs("Buzzing"));
    yield* seat.play({ _tag: "Buzz" });
    const answering = yield* table.host.until(`${seat.name} answering`, (room) => {
      const view = viewOf(room);
      return view?._tag === "Answering" && view.responderId === seat.key.playerId;
    });
    return answering;
  });

const judge = (table: BoardTable, correct: boolean) => table.host.play({ _tag: "Judge", correct });

const continueToBoard = (table: BoardTable, seats: ReadonlyArray<BoardSeat>) =>
  Effect.gen(function* () {
    yield* inPhase(seats, "the answer", "Revealed");
    yield* table.host.play({ _tag: "Continue" });
    yield* inPhase(seats, "the board", "Picking");
  });

const isOnline = (name: string, online: boolean) => (room: RoomState<BoardView>) =>
  room.seats.some(
    (seat) => seat.name === name && seat.presence === (online ? "online" : "offline"),
  );

const judgeFinal = (table: BoardTable, rightAnswerer: BoardSeat) =>
  Effect.gen(function* () {
    for (;;) {
      const room = yield* table.host.until(
        "a final answer to judge",
        phaseIs("FinalJudging", "GameOver"),
      );
      const view = viewOf(room);
      if (view?._tag !== "FinalJudging") return;
      const upcoming = view.upcoming;
      if (upcoming === undefined) return yield* failWith("the host has no final answer to read");
      const correct = upcoming.playerId === rightAnswerer.key.playerId;
      yield* table.host.play({ _tag: "JudgeFinal", correct });
      yield* table.host.until("the next verdict", (next) => {
        const after = viewOf(next);
        return after?._tag !== "FinalJudging" || after.verdicts.length > view.verdicts.length;
      });
    }
  });

/**
 * «Табло»: the host presents and judges, three guests play both rounds (the host ends each
 * early) and the final. A guest presses too early, one answers wrong and another right, and one
 * drops out between questions and is back before the buzzers open.
 */
export const playBoard = (host: Account) =>
  Effect.gen(function* () {
    const room = yield* openRoom(host, {
      name: "Playtest board",
      mode: "board",
      settings: { maxPlayers: 6 },
    });
    const pack = yield* createPack(host, BOARD_PACK);
    yield* loadPack(host, room.code, pack.id);
    const table = yield* gather(Board, host, room, ["Ari", "Bo", "Cy"]);
    const [ari, bo, cy] = table.guests;
    if (ari === undefined || bo === undefined || cy === undefined) {
      return yield* failWith("three contestants should be seated");
    }
    yield* startGame(table);
    const setup = viewOf(yield* table.host.until("the set", phaseIs("Setup")));
    yield* check(
      setup?._tag === "Setup" && setup.set.title === "Playtest board",
      "the loaded pack is not the set on the board",
    );
    yield* table.host.play({ _tag: "Begin" });
    const everyone = [table.host, ari, bo, cy];
    yield* inPhase(everyone, "the board", "Picking");
    yield* table.screen.until("the board", (view) => phaseIs("Picking")(view.room));

    // Round one, 100: Cy presses before the buzzers open, Ari answers wrong, Bo right.
    const first = yield* chooserOf(table, [ari, bo, cy]);
    yield* pick(first, everyone, 0, 0);
    yield* checkAnswerSealed(table, [ari, bo, cy]);
    yield* cy.play({ _tag: "Buzz" });
    yield* table.host.until("Cy locked out", (current) => {
      const view = viewOf(current);
      return (
        view?._tag === "Reading" && view.lockouts.some((lock) => lock.playerId === cy.key.playerId)
      );
    });
    yield* buzzIn(table, ari);
    yield* judge(table, false);
    yield* buzzIn(table, bo);
    yield* judge(table, true);
    yield* continueToBoard(table, everyone);
    yield* checkScores(everyone, [
      [ari, -100],
      [bo, 100],
      [cy, 0],
    ]);
    yield* check((yield* chooserOf(table, [ari, bo, cy])) === bo, "a right answer takes the board");

    // Cy's phone drops; Bo picks 200 and Cy is back while it is read out, and takes it.
    yield* cy.drop;
    yield* table.host.until("Cy offline", isOnline("Cy", false));
    yield* bo.play({ _tag: "PickCell", theme: 1, row: 1 });
    const cyBack = yield* sit(Board, cy.name, cy.key);
    yield* table.host.until("Cy back online", isOnline("Cy", true));
    const players = [table.host, ari, bo, cyBack];
    yield* inPhase(players, "the question read out", "Reading", "Buzzing");
    yield* buzzIn(table, cyBack);
    yield* judge(table, true);
    yield* continueToBoard(table, players);
    yield* checkScores(players, [
      [ari, -100],
      [bo, 100],
      [cyBack, 200],
    ]);

    // Round two opens with the player furthest behind in control.
    yield* table.host.play({ _tag: "EndRound" });
    for (const seat of players) {
      yield* seat.until("round two's board", (current) => {
        const view = viewOf(current);
        return view?._tag === "Picking" && view.board.round === 2;
      });
    }
    const second = yield* chooserOf(table, [ari, bo, cyBack]);
    yield* check(second === ari, `${second.name} opens round two, expected Ari`);
    yield* pick(ari, players, 0, 0);
    yield* buzzIn(table, ari);
    yield* judge(table, true);
    yield* continueToBoard(table, players);
    yield* checkScores(players, [
      [ari, 100],
      [bo, 100],
      [cyBack, 200],
    ]);

    // The final: everyone with points wagers, answers, and the host judges from the back.
    yield* table.host.play({ _tag: "EndRound" });
    yield* inPhase(players, "the final's wagers", "FinalWagers");
    const tooMuch = yield* ari.playRefused({ _tag: "Wager", wager: 500 });
    yield* check(tooMuch === "Invalid", `a wager over the score was refused with ${tooMuch}`);
    yield* ari.play({ _tag: "Wager", wager: 0 });
    yield* bo.play({ _tag: "Wager", wager: 100 });
    yield* cyBack.play({ _tag: "Wager", wager: 50 });
    yield* inPhase(players, "the final question", "FinalAnswers");
    yield* ari.play({ _tag: "AnswerFinal", response: "No" });
    yield* bo.play({ _tag: "AnswerFinal", response: FINAL_ANSWER });
    yield* cyBack.play({ _tag: "AnswerFinal", response: "Maybe" });
    yield* judgeFinal(table, bo);

    yield* inPhase(players, "the standings", "GameOver");
    yield* table.screen.until("the standings", (view) => phaseIs("GameOver")(view.room));
    const ranking = [
      [bo, 200, 1],
      [cyBack, 150, 2],
      [ari, 100, 3],
    ] as const;
    for (const seat of players) {
      const view = yield* currentView(seat);
      const standings = view?._tag === "GameOver" ? view.standings : [];
      for (const [player, points, rank] of ranking) {
        const standing = standings.find((entry) => entry.playerId === player.key.playerId);
        yield* check(
          standing?.points === points && standing.rank === rank,
          `${seat.name} ranks ${player.name} ${JSON.stringify(standing)}, expected ${points}/#${rank}`,
        );
      }
    }
    yield* finishGame({ ...table, guests: [ari, bo, cyBack] });
    return { roomCode: room.code };
  }).pipe(during("playing a board"));

const SMALL_SIDE = 3;

const smallTheme = (theme: number) => ({
  title: `Small ${theme}`,
  questions: Array.from({ length: SMALL_SIDE }, (_, row) => ({
    question: `S${theme}.${row}?`,
    answer: `S${theme}.${row}`,
  })),
});

const SMALL_PACK: CreatePackPayload = {
  title: "Playtest small board",
  language: "en",
  gameId: "board",
  content: {
    set: {
      id: "playtest-small",
      title: "Playtest small board",
      locale: "en",
      rounds: [{ themes: Array.from({ length: SMALL_SIDE }, (_, theme) => smallTheme(theme)) }],
    },
  },
};

const SMALL_CELLS = Array.from({ length: SMALL_SIDE * SMALL_SIDE }, (_, index) => ({
  theme: Math.floor(index / SMALL_SIDE),
  row: index % SMALL_SIDE,
}));

const isReadingCell =
  (cell: { readonly theme: number; readonly row: number }) => (room: RoomState<BoardView>) => {
    const view = viewOf(room);
    if (view?._tag !== "Reading" && view?._tag !== "Buzzing") return false;
    return view.prompt.question === `S${cell.theme}.${cell.row}?`;
  };

/** The host picks a cell, shows its answer at once and goes back to the board. */
const skipCell = (
  table: BoardTable,
  seats: ReadonlyArray<BoardSeat>,
  cell: { readonly theme: number; readonly row: number },
) =>
  Effect.gen(function* () {
    yield* inPhase(seats, "the board", "Picking");
    yield* table.host.play({ _tag: "PickCell", ...cell });
    yield* inPhase(seats, "the question read out", "Reading", "Buzzing");
    yield* table.host.play({ _tag: "Reveal" });
    yield* inPhase(seats, "the answer", "Revealed");
    yield* table.host.play({ _tag: "Continue" });
  });

/**
 * «Табло» on a 3 × 3 board without a final: after eight picks the ninth cell is no choice, so it
 * is read out on every phone and the TV without anyone picking it.
 */
export const playBoardLastCell = (host: Account) =>
  Effect.gen(function* () {
    const room = yield* openRoom(host, {
      name: "Playtest small board",
      mode: "board",
      settings: { maxPlayers: 6 },
    });
    const pack = yield* createPack(host, SMALL_PACK);
    yield* loadPack(host, room.code, pack.id);
    const table = yield* gather(Board, host, room, ["Ari", "Bo"]);
    yield* startGame(table);
    yield* table.host.until("the set", phaseIs("Setup"));
    yield* table.host.play({ _tag: "Begin" });
    const everyone = [table.host, ...table.guests];
    for (const cell of SMALL_CELLS.slice(0, -1)) yield* skipCell(table, everyone, cell);

    const last = SMALL_CELLS.at(-1);
    if (last === undefined) return yield* failWith("the small board has no cells");
    for (const seat of everyone) yield* seat.until("the last cell, unpicked", isReadingCell(last));
    yield* table.screen.until("the last cell", (view) => isReadingCell(last)(view.room));
    yield* table.host.play({ _tag: "Reveal" });
    yield* inPhase(everyone, "the answer", "Revealed");
    yield* table.host.play({ _tag: "Continue" });
    yield* inPhase(everyone, "the standings", "GameOver");
    yield* finishGame(table);
    return { roomCode: room.code };
  }).pipe(during("playing a board's last cell"));

const isTyping = (seat: BoardSeat) => (room: RoomState<BoardView>) => {
  const view = viewOf(room);
  return view?._tag === "Typing" && view.responderId === seat.key.playerId;
};

const verdictOf = (room: RoomState<BoardView>) => {
  const view = viewOf(room);
  return view?._tag === "Revealed" ? view.verdict : undefined;
};

/** Someone picks a cell; once the buzzers open `responder` buzzes and the phone asks to type. */
const buzzToType = (table: BoardTable, seats: ReadonlyArray<BoardSeat>, responder: BoardSeat) =>
  Effect.gen(function* () {
    const picking = yield* table.host.until("the board", phaseIs("Picking"));
    const view = viewOf(picking);
    const chooserId = view !== undefined && "chooserId" in view ? view.chooserId : "";
    const chooser = seats.find((seat) => seat.key.playerId === chooserId) ?? table.host;
    const cell = firstOpenCellOf(view);
    yield* chooser.play({ _tag: "PickCell", ...cell });
    yield* responder.until("the buzzers open", phaseIs("Buzzing"));
    yield* responder.play({ _tag: "Buzz" });
    yield* responder.until("typing the answer", isTyping(responder));
    const typing = viewOf(yield* responder.room);
    return typing?._tag === "Typing" ? typing.prompt.question : "";
  });

const firstOpenCellOf = (view: BoardView | undefined) => {
  const themes = view !== undefined && "board" in view ? view.board.themes : [];
  for (const [theme, column] of themes.entries()) {
    const row = column.cells.findIndex((cell) => !cell.played);
    if (row >= 0) return { theme, row };
  }
  return { theme: 0, row: 0 };
};

// The pack's answer to each question, as the playtest wrote it: "Q1.0.0?" answers "A1.0.0".
const answerTo = (question: string) => question.replace(/^Q/, "A").replace(/\?$/, "");

/**
 * «Табло» without a host: the creator plays too. An exact answer is settled at once; a near
 * miss goes to the judge, which is unsure without an AI model, so the table votes it through.
 */
export const playHostlessBoard = (host: Account) =>
  Effect.gen(function* () {
    const room = yield* openRoom(host, {
      name: "Playtest hostless board",
      mode: "board",
      settings: { maxPlayers: 6 },
    });
    const pack = yield* createPack(host, BOARD_PACK);
    yield* loadPack(host, room.code, pack.id);
    const table = yield* gather(Board, host, room, ["Ari", "Bo"]);
    const [ari, bo] = table.guests;
    if (ari === undefined || bo === undefined) return yield* failWith("two guests should sit");
    const everyone = [table.host, ari, bo];
    yield* startGame(table);
    yield* table.host.until("the set", phaseIs("Setup"));
    yield* table.host.play({ _tag: "SetHost", host: "none" });
    yield* table.host.play({ _tag: "Begin" });
    yield* inPhase(everyone, "the board", "Picking");

    // An exact answer, typed by the creator: no judge, the points and the board are theirs.
    const first = yield* buzzToType(table, everyone, table.host);
    yield* table.host.play({ _tag: "SubmitAnswer", text: answerTo(first) });
    const exact = yield* table.screen.until(
      "the verdict",
      (view) => verdictOf(view.room) !== undefined,
    );
    yield* check(
      verdictOf(exact.room)?.by === "match" && verdictOf(exact.room)?.correct === true,
      `the exact answer was settled as ${JSON.stringify(verdictOf(exact.room))}`,
    );

    // A near miss from Ari: the judge is unsure without a model, so Bo and the creator vote.
    yield* buzzToType(table, everyone, ari);
    yield* ari.play({ _tag: "SubmitAnswer", text: "something close" });
    for (const voter of [table.host, bo]) {
      yield* voter.until("the vote", phaseIs("Voting"));
      yield* voter.play({ _tag: "Vote", accept: true });
    }
    const voted = yield* ari.until("the verdict", (current) => verdictOf(current) !== undefined);
    yield* check(
      verdictOf(voted)?.by === "vote" && verdictOf(voted)?.correct === true,
      `the voted answer was settled as ${JSON.stringify(verdictOf(voted))}`,
    );
    yield* inPhase(everyone, "the board again", "Picking");
    yield* finishGame(table);
    return { roomCode: room.code };
  }).pipe(during("playing a board without a host"));
