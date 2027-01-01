import { Match } from "effect";
import {
  actingPlayerId,
  isHost,
  reject,
  type Actor,
  type GameContext,
  type Intent,
} from "@partyround/game-sdk";
import type { BoardAction } from "../schema/action";
import type { BoardState } from "../schema/state";
import { answerFinal, finalAnswersClosed, judgeFinal, wager, wagersClosed } from "./final";
import { finalJudgeAnswered, finalJudgeTimedOut, finalVote, finalVotesClosed } from "./final-typed";
import { continueGame, endRound, mayPick, pickCell, revealHeld } from "./picking";
import { buzz, buzzersOpen, buzzWindowClosed, judge, pressEarly, reveal } from "./question";
import { begin, pickSet, playAgain, setHost } from "./setup";
import { bidsClosed, gift, passBid, placeBid } from "./specials";
import { isHosted, type BoardTransition } from "./table";
import {
  answerClosed,
  judgeAnswered,
  judgeTimedOut,
  submitAnswer,
  vote,
  votesClosed,
} from "./typed-answer";

type Phase = BoardState["_tag"];
type InPhase<Tag extends Phase> = Extract<BoardState, { readonly _tag: Tag }>;

const isPhase = <Tag extends Phase>(state: BoardState, tag: Tag): state is InPhase<Tag> =>
  state._tag === tag;

const inPhase = <Tag extends Phase>(
  state: BoardState,
  tag: Tag,
  run: (state: InPhase<Tag>) => BoardTransition,
): BoardTransition =>
  isPhase(state, tag) ? run(state) : reject("WrongPhase", `The board is not in ${tag}`);

const asHost = (actor: Actor, run: (hostId: string) => BoardTransition): BoardTransition => {
  const playerId = actingPlayerId(actor);
  if (playerId === undefined || !isHost(actor)) {
    return reject("NotHost", "Only the host can do this");
  }
  return run(playerId);
};

const asPlayer = (actor: Actor, run: (playerId: string) => BoardTransition) => {
  const playerId = actingPlayerId(actor);
  if (playerId === undefined) return reject("Invalid", "The clock cannot play");
  return run(playerId);
};

const asClock = (actor: Actor, run: () => BoardTransition): BoardTransition =>
  actor._tag === "Timer" ? run() : reject("Invalid", "Only the clock closes a window");

const asService = (actor: Actor, run: () => BoardTransition): BoardTransition =>
  actor._tag === "Service" ? run() : reject("Invalid", "Only the server's judge answers");

// Judging belongs to a host who presents; without one the game and the table judge.
const asPresenter = (
  actor: Actor,
  state: BoardState,
  run: (hostId: string) => BoardTransition,
): BoardTransition => {
  if ("table" in state && !isHosted(state.table)) {
    return reject("WrongPhase", "Nobody judges a game without a host");
  }
  return asHost(actor, run);
};

const voteAny = (state: BoardState, playerId: string, accept: boolean, context: GameContext) => {
  if (isPhase(state, "FinalJudging")) return finalVote(state, playerId, accept, context);
  return inPhase(state, "Voting", (voting) => vote(voting, playerId, accept, context));
};

const judgedAny = (
  state: BoardState,
  id: string,
  verdict: "yes" | "no" | "unsure",
  context: GameContext,
) => {
  if (isPhase(state, "FinalJudging")) return finalJudgeAnswered(state, id, verdict, context);
  return inPhase(state, "Checking", (checking) => judgeAnswered(checking, id, verdict, context));
};

const judgeTimeoutAny = (state: BoardState, at: number, context: GameContext) => {
  if (isPhase(state, "FinalJudging")) return finalJudgeTimedOut(state, at, context);
  return inPhase(state, "Checking", (checking) => judgeTimedOut(checking, at, context));
};

const votesClosedAny = (state: BoardState, at: number, context: GameContext) => {
  if (isPhase(state, "FinalJudging")) return finalVotesClosed(state, at, context);
  return inPhase(state, "Voting", (voting) => votesClosed(voting, at, context));
};

/** The player in control acts here, or the host on their behalf. */
const asChooser = (
  actor: Actor,
  state: { readonly table: { readonly chooserId: string } },
  run: () => BoardTransition,
): BoardTransition =>
  asPlayer(actor, (playerId) =>
    mayPick(state.table, playerId, isHost(actor))
      ? run()
      : reject("NotYourTurn", "The player in control chooses"),
  );

const buzzAny = (state: BoardState, playerId: string, context: GameContext) => {
  if (isPhase(state, "Reading")) return pressEarly(state, playerId, context);
  return inPhase(state, "Buzzing", (buzzing) => buzz(buzzing, playerId, context));
};

const revealAny = (state: BoardState): BoardTransition => {
  if (isPhase(state, "Reading") || isPhase(state, "Buzzing") || isPhase(state, "Unanswered")) {
    return reveal(state);
  }
  return reject("WrongPhase", "There is no question to reveal");
};

export const transition = (
  state: BoardState,
  intent: Intent<BoardAction>,
  context: GameContext,
): BoardTransition => {
  const { actor } = intent;
  return Match.valueTags(intent.action, {
    PickSet: ({ set, host }) =>
      asHost(actor, () => inPhase(state, "Setup", (s) => pickSet(s, set, host))),
    SetHost: ({ host }) => asHost(actor, () => inPhase(state, "Setup", (s) => setHost(s, host))),
    Begin: () =>
      asHost(actor, (hostId) => inPhase(state, "Setup", (s) => begin(s, hostId, context))),
    PickCell: (cell) =>
      inPhase(state, "Picking", (picking) =>
        asChooser(actor, picking, () => pickCell(picking, cell, context)),
      ),
    Gift: ({ to }) =>
      inPhase(state, "Gifting", (gifting) =>
        asChooser(actor, gifting, () => gift(gifting, to, context)),
      ),
    Buzz: () => asPlayer(actor, (playerId) => buzzAny(state, playerId, context)),
    PlaceBid: ({ amount }) =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "Bidding", (bidding) => placeBid(bidding, playerId, amount, context)),
      ),
    PassBid: () =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "Bidding", (bidding) => passBid(bidding, playerId, context)),
      ),
    Wager: (sent) =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "FinalWagers", (wagers) => wager(wagers, playerId, sent.wager, context)),
      ),
    AnswerFinal: ({ response }) =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "FinalAnswers", (answers) =>
          answerFinal(answers, playerId, response, context),
        ),
      ),
    Judge: ({ correct }) =>
      asPresenter(actor, state, () =>
        inPhase(state, "Answering", (s) => judge(s, correct, context)),
      ),
    Reveal: () => asPresenter(actor, state, () => revealAny(state)),
    Continue: () =>
      asPresenter(actor, state, () => inPhase(state, "Revealed", (s) => continueGame(s, context))),
    EndRound: () => asHost(actor, () => inPhase(state, "Picking", (s) => endRound(s, context))),
    JudgeFinal: ({ correct }) =>
      asPresenter(actor, state, () =>
        inPhase(state, "FinalJudging", (s) => judgeFinal(s, correct)),
      ),
    PlayAgain: () => asHost(actor, () => inPhase(state, "GameOver", playAgain)),
    BuzzersOpen: ({ at }) =>
      asClock(actor, () => inPhase(state, "Reading", (s) => buzzersOpen(s, at, context))),
    BuzzWindowClosed: ({ at }) =>
      asClock(actor, () => inPhase(state, "Buzzing", (s) => buzzWindowClosed(s, at, context))),
    BidsClosed: ({ at }) =>
      asClock(actor, () => inPhase(state, "Bidding", (s) => bidsClosed(s, at, context))),
    WagersClosed: ({ at }) =>
      asClock(actor, () => inPhase(state, "FinalWagers", (s) => wagersClosed(s, at, context))),
    FinalAnswersClosed: ({ at }) =>
      asClock(actor, () =>
        inPhase(state, "FinalAnswers", (s) => finalAnswersClosed(s, at, context)),
      ),
    // A game without a host (docs/board-hostless.md).
    SubmitAnswer: ({ text }) =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "Typing", (typing) => submitAnswer(typing, playerId, text, context)),
      ),
    Vote: ({ accept }) => asPlayer(actor, (playerId) => voteAny(state, playerId, accept, context)),
    JudgeAnswered: ({ id, verdict }) =>
      asService(actor, () => judgedAny(state, id, verdict, context)),
    AnswerClosed: ({ at }) =>
      asClock(actor, () => inPhase(state, "Typing", (s) => answerClosed(s, at, context))),
    JudgeTimedOut: ({ at }) => asClock(actor, () => judgeTimeoutAny(state, at, context)),
    VotesClosed: ({ at }) => asClock(actor, () => votesClosedAny(state, at, context)),
    RevealHeld: ({ at }) =>
      asClock(actor, () => inPhase(state, "Revealed", (s) => revealHeld(s, at, context))),
  });
};
