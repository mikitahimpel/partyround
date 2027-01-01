import { Result } from "effect";
import { Actor, type GameContext } from "@partyround/game-sdk";
import { Board } from "./definition";
import { BoardAction } from "./schema/action";
import { BoardState, type Cell } from "./schema/state";

export const HOST = "host";
export const CONTESTANTS = ["ana", "ben", "cleo"] as const;
export const PLAYERS = [HOST, ...CONTESTANTS] as const;
export const NOW = 10_000;
export const SEED = 7;

export const context = (overrides: Partial<GameContext> = {}): GameContext => ({
  now: NOW,
  seed: SEED,
  players: PLAYERS,
  ...overrides,
});

export const actor = (playerId: string): Actor =>
  Actor.cases.Player.make({ playerId, role: playerId === HOST ? "host" : "guest" });

export const CLOCK: Actor = Actor.cases.Timer.make({});

export const applyAs = (
  state: BoardState,
  who: Actor,
  action: BoardAction,
  overrides: Partial<GameContext> = {},
) => Board.transition(state, { actor: who, action }, context(overrides));

export const apply = (
  state: BoardState,
  playerId: string,
  action: BoardAction,
  overrides: Partial<GameContext> = {},
) => applyAs(state, actor(playerId), action, overrides);

export const applyOk = (
  state: BoardState,
  playerId: string,
  action: BoardAction,
  overrides: Partial<GameContext> = {},
) => Result.getOrThrow(apply(state, playerId, action, overrides)).state;

export const tickOk = (state: BoardState, action: BoardAction) =>
  Result.getOrThrow(applyAs(state, CLOCK, action)).state;

export const outcomeOf = (result: ReturnType<typeof applyAs>) =>
  Result.isFailure(result) ? result.failure.reason : "Accepted";

export const expectPhase = <Tag extends BoardState["_tag"]>(state: BoardState, tag: Tag) => {
  if (state._tag !== tag) throw new Error(`expected ${tag}, got ${state._tag}`);
  return state as Extract<BoardState, { readonly _tag: Tag }>;
};

const { cases } = BoardAction;
export const act = {
  begin: cases.Begin.make({}),
  buzz: cases.Buzz.make({}),
  reveal: cases.Reveal.make({}),
  continue: cases.Continue.make({}),
  endRound: cases.EndRound.make({}),
  passBid: cases.PassBid.make({}),
  playAgain: cases.PlayAgain.make({}),
  pick: (cell: Cell) => cases.PickCell.make(cell),
  judge: (correct: boolean) => cases.Judge.make({ correct }),
  judgeFinal: (correct: boolean) => cases.JudgeFinal.make({ correct }),
  gift: (to: string) => cases.Gift.make({ to }),
  bid: (amount: number) => cases.PlaceBid.make({ amount }),
  wager: (wager: number) => cases.Wager.make({ wager }),
  answerFinal: (response: string) => cases.AnswerFinal.make({ response }),
  setHost: (host: "person" | "none") => cases.SetHost.make({ host }),
  submit: (text: string) => cases.SubmitAnswer.make({ text }),
  vote: (accept: boolean) => cases.Vote.make({ accept }),
  judged: (id: string, verdict: "yes" | "no" | "unsure") =>
    cases.JudgeAnswered.make({ id, verdict }),
};

// Cells of the built-in English set, round one.
export const PLAIN: Cell = { theme: 1, row: 0 };
export const PLAIN_ANSWER = "A fridge";
export const GIFT: Cell = { theme: 2, row: 2 };
export const BID: Cell = { theme: 0, row: 4 };

export const setup = (): BoardState => Board.initial({}, context());

export const picking = () => expectPhase(applyOk(setup(), HOST, act.begin), "Picking");

export const chooserOf = (state: BoardState) => expectPhase(state, "Picking").table.chooserId;

export const othersThan = (playerId: string) =>
  CONTESTANTS.filter((contestant) => contestant !== playerId);

export const reading = (cell: Cell = PLAIN) =>
  expectPhase(applyOk(picking(), HOST, act.pick(cell)), "Reading");

export const buzzing = (cell: Cell = PLAIN) => {
  const state = reading(cell);
  return expectPhase(tickOk(state, cases.BuzzersOpen.make({ at: state.opensAt })), "Buzzing");
};

export const answering = (playerId: string = CONTESTANTS[0], cell: Cell = PLAIN) =>
  expectPhase(applyOk(buzzing(cell), playerId, act.buzz), "Answering");

export const revealed = () => expectPhase(applyOk(answering(), HOST, act.judge(true)), "Revealed");

// A game without a host: the creator plays, answers are typed and checked.
export const SERVICE: Actor = Actor.cases.Service.make({});
export const UNMATCHED = "Cold box";

export const hostlessPicking = () => {
  const chosen = applyOk(setup(), HOST, act.setHost("none"));
  return expectPhase(applyOk(chosen, HOST, act.begin), "Picking");
};

export const hostlessBuzzing = (cell: Cell = PLAIN) => {
  const read = expectPhase(applyOk(hostlessPicking(), HOST, act.pick(cell)), "Reading");
  return expectPhase(tickOk(read, cases.BuzzersOpen.make({ at: read.opensAt })), "Buzzing");
};

export const typing = (playerId: string = CONTESTANTS[0], cell: Cell = PLAIN) =>
  expectPhase(applyOk(hostlessBuzzing(cell), playerId, act.buzz), "Typing");

export const checking = (playerId: string = CONTESTANTS[0], response: string = UNMATCHED) =>
  expectPhase(applyOk(typing(playerId), playerId, act.submit(response)), "Checking");

export const judgedOk = (state: BoardState, verdict: "yes" | "no" | "unsure") => {
  const requestId = expectPhase(state, "Checking").requestId;
  return Result.getOrThrow(applyAs(state, SERVICE, act.judged(requestId, verdict))).state;
};

export const voting = (playerId: string = CONTESTANTS[0]) =>
  expectPhase(judgedOk(checking(playerId), "unsure"), "Voting");

export const gifting = () => expectPhase(applyOk(picking(), HOST, act.pick(GIFT)), "Gifting");

export const bidding = () => expectPhase(applyOk(picking(), HOST, act.pick(BID)), "Bidding");

export const unanswered = () => {
  const state = buzzing();
  return expectPhase(
    tickOk(state, cases.BuzzWindowClosed.make({ at: state.closesAt })),
    "Unanswered",
  );
};

/**
 * One question answered right by `playerId`, from the picking phase back to picking. A round's
 * last cell opens by itself, so a state already reading it counts as picked.
 */
export const scoreOn = (state: BoardState, cell: Cell, playerId: string, correct = true) => {
  const picked = state._tag === "Reading" ? state : applyOk(state, HOST, act.pick(cell));
  const read = expectPhase(picked, "Reading");
  const open = tickOk(read, cases.BuzzersOpen.make({ at: read.opensAt }));
  const answer = applyOk(open, playerId, act.buzz);
  const judged = applyOk(answer, HOST, act.judge(correct));
  const shown = judged._tag === "Revealed" ? judged : applyOk(judged, HOST, act.reveal);
  return applyOk(shown, HOST, act.continue);
};

/** Ana and Ben earn points in round one, Cleo loses some; then both rounds end. */
export const finalWagers = () => {
  let state: BoardState = picking();
  state = scoreOn(state, { theme: 1, row: 4 }, "ana");
  state = scoreOn(state, { theme: 1, row: 1 }, "ben");
  state = scoreOn(state, { theme: 1, row: 2 }, "cleo", false);
  state = applyOk(applyOk(state, HOST, act.endRound), HOST, act.endRound);
  return expectPhase(state, "FinalWagers");
};

export const finalAnswers = () => {
  let state: BoardState = finalWagers();
  state = applyOk(state, "ana", act.wager(500));
  state = applyOk(state, "ben", act.wager(100));
  return expectPhase(state, "FinalAnswers");
};

export const finalJudging = () => {
  let state: BoardState = finalAnswers();
  state = applyOk(state, "ana", act.answerFinal("Bell"));
  state = applyOk(state, "ben", act.answerFinal("Edison"));
  return expectPhase(state, "FinalJudging");
};

export const gameOver = () => {
  let state: BoardState = finalJudging();
  state = applyOk(state, HOST, act.judgeFinal(false));
  state = applyOk(state, HOST, act.judgeFinal(true));
  return expectPhase(state, "GameOver");
};
