import { Match } from "effect";
import {
  actingPlayerId,
  isHost,
  reject,
  type Actor,
  type GameContext,
  type Intent,
} from "@partyround/game-core";
import type { SignalAction } from "../schema/action";
import type { SignalState } from "../schema/state";
import { begin, pickDeck, playAgain, setCycles } from "./choosing";
import { clueTimedOut, lockCandidate } from "./revealing";
import { nextRound } from "./round-over";
import { sendClues, sendTimedOut } from "./sending";
import type { SignalTransition } from "./signal-transition";

type Phase = SignalState["_tag"];
type InPhase<Tag extends Phase> = Extract<SignalState, { readonly _tag: Tag }>;

const isPhase = <Tag extends Phase>(state: SignalState, tag: Tag): state is InPhase<Tag> =>
  state._tag === tag;

const inPhase = <Tag extends Phase>(
  state: SignalState,
  tag: Tag,
  run: (state: InPhase<Tag>) => SignalTransition,
): SignalTransition => {
  return isPhase(state, tag) ? run(state) : reject("WrongPhase", `Signal is not in ${tag}`);
};

const asHost = (actor: Actor, run: () => SignalTransition): SignalTransition =>
  isHost(actor) ? run() : reject("NotHost", "Only the host can do this");

const asPlayer = (actor: Actor, run: (playerId: string) => SignalTransition) => {
  const playerId = actingPlayerId(actor);
  if (playerId === undefined) return reject("Invalid", "The clock cannot play");
  return run(playerId);
};

const asClock = (actor: Actor, run: () => SignalTransition): SignalTransition =>
  actor._tag === "Timer" ? run() : reject("Invalid", "Only the clock ends a window");

export const transition = (
  state: SignalState,
  intent: Intent<SignalAction>,
  context: GameContext,
): SignalTransition => {
  const { actor } = intent;
  return Match.valueTags(intent.action, {
    PickDeck: ({ deck }) =>
      asHost(actor, () => inPhase(state, "Choosing", (choosing) => pickDeck(choosing, deck))),
    SetCycles: ({ cycles }) =>
      asHost(actor, () => inPhase(state, "Choosing", (choosing) => setCycles(choosing, cycles))),
    Begin: () =>
      asHost(actor, () => inPhase(state, "Choosing", (choosing) => begin(choosing, context))),
    SendClues: ({ picks }) =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "Sending", (sending) => sendClues(sending, playerId, picks, context)),
      ),
    Lock: ({ candidateIndex }) =>
      asPlayer(actor, (playerId) =>
        inPhase(state, "Revealing", (revealing) =>
          lockCandidate(revealing, playerId, candidateIndex, context),
        ),
      ),
    NextRound: () =>
      asHost(actor, () => inPhase(state, "RoundOver", (over) => nextRound(over, context))),
    PlayAgain: () => asHost(actor, () => inPhase(state, "GameOver", playAgain)),
    SendTimedOut: ({ round }) =>
      asClock(actor, () => inPhase(state, "Sending", (sending) => sendTimedOut(sending, round))),
    ClueTimedOut: (timeout) =>
      asClock(actor, () =>
        inPhase(state, "Revealing", (revealing) => clueTimedOut(revealing, timeout, context)),
      ),
  });
};
