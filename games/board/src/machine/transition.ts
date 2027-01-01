import { Match } from "effect";
import {
  actingPlayerId,
  isHost,
  isTooSoon,
  reject,
  type Actor,
  type GameContext,
  type Intent,
} from "@partyround/game-sdk";
import type { BoardAction } from "../schema/action";
import type { BoardState, Revealed } from "../schema/state";
import { answerFinal, finalAnswersClosed, judgeFinal, wager, wagersClosed } from "./final";
import { continueGame, endRound, mayPick, pickCell } from "./picking";
import { buzz, buzzersOpen, buzzWindowClosed, judge, pressEarly, reveal } from "./question";
import { begin, pickSet, playAgain } from "./setup";
import { bidsClosed, gift, passBid, placeBid } from "./specials";
import type { BoardTransition } from "./table";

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

const revealAny = (state: BoardState, context: GameContext): BoardTransition => {
  if (isPhase(state, "Reading") || isPhase(state, "Buzzing") || isPhase(state, "Unanswered")) {
    return reveal(state, context);
  }
  return reject("WrongPhase", "There is no question to reveal");
};

const STILL_SHOWN = "Players are still reading the answer; hold the button to move on now";

const continueAfterHold = (
  state: Revealed,
  early: boolean | undefined,
  context: GameContext,
): BoardTransition =>
  isTooSoon(state.heldUntil, early, context.now)
    ? reject("Invalid", STILL_SHOWN)
    : continueGame(state, context);

export const transition = (
  state: BoardState,
  intent: Intent<BoardAction>,
  context: GameContext,
): BoardTransition => {
  const { actor } = intent;
  return Match.valueTags(intent.action, {
    PickSet: ({ set }) => asHost(actor, () => inPhase(state, "Setup", (s) => pickSet(s, set))),
    Begin: () =>
      asHost(actor, (hostId) => inPhase(state, "Setup", (s) => begin(s, hostId, context))),
    PickCell: (cell) =>
      inPhase(state, "Picking", (picking) =>
        asChooser(actor, picking, () => pickCell(picking, cell, context)),
      ),
    Gift: ({ to }) =>
      inPhase(state, "Gifting", (gifting) => asChooser(actor, gifting, () => gift(gifting, to))),
    Buzz: () => asPlayer(actor, (playerId) => buzzAny(state, playerId, context)),
    PlaceBid: ({ amount }) =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "Bidding", (bidding) => placeBid(bidding, playerId, amount)),
      ),
    PassBid: () =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "Bidding", (bidding) => passBid(bidding, playerId)),
      ),
    Wager: (sent) =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "FinalWagers", (wagers) => wager(wagers, playerId, sent.wager, context)),
      ),
    AnswerFinal: ({ response }) =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "FinalAnswers", (answers) => answerFinal(answers, playerId, response)),
      ),
    Judge: ({ correct }) =>
      asHost(actor, () => inPhase(state, "Answering", (s) => judge(s, correct, context))),
    Reveal: () => asHost(actor, () => revealAny(state, context)),
    Continue: ({ early }) =>
      asHost(actor, () => inPhase(state, "Revealed", (s) => continueAfterHold(s, early, context))),
    EndRound: () => asHost(actor, () => inPhase(state, "Picking", (s) => endRound(s, context))),
    JudgeFinal: ({ correct }) =>
      asHost(actor, () => inPhase(state, "FinalJudging", (s) => judgeFinal(s, correct))),
    PlayAgain: () => asHost(actor, () => inPhase(state, "GameOver", playAgain)),
    BuzzersOpen: ({ at }) =>
      asClock(actor, () => inPhase(state, "Reading", (s) => buzzersOpen(s, at, context))),
    BuzzWindowClosed: ({ at }) =>
      asClock(actor, () => inPhase(state, "Buzzing", (s) => buzzWindowClosed(s, at))),
    BidsClosed: ({ at }) =>
      asClock(actor, () => inPhase(state, "Bidding", (s) => bidsClosed(s, at))),
    WagersClosed: ({ at }) =>
      asClock(actor, () => inPhase(state, "FinalWagers", (s) => wagersClosed(s, at, context))),
    FinalAnswersClosed: ({ at }) =>
      asClock(actor, () => inPhase(state, "FinalAnswers", (s) => finalAnswersClosed(s, at))),
  });
};
