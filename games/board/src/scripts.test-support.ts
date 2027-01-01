import { Arbitrary, Result, Schema } from "effect";
import type { Actor } from "@partyround/game-sdk";
import { Board } from "./definition";
import { BoardAction } from "./schema/action";
import { BoardState } from "./schema/state";
import {
  act,
  actor,
  CLOCK,
  context,
  CONTESTANTS,
  HOST,
  PLAYERS,
  setup,
} from "./fixtures.test-support";

const MAX_SCRIPT_LENGTH = 80;
// Each scripted step moves the clock on, so lockouts expire and timers fall due.
const STEP_MS = 700;

const { cases } = BoardAction;
// Question sets are left out: a decoded set is checked by its own tests, and generating fifty
// questions per sample would dominate the run.
const RandomAction = Schema.Union([
  cases.Begin,
  cases.PickCell,
  cases.Gift,
  cases.Buzz,
  cases.PlaceBid,
  cases.PassBid,
  cases.Wager,
  cases.AnswerFinal,
  cases.Judge,
  cases.Reveal,
  cases.Continue,
  cases.EndRound,
  cases.JudgeFinal,
  cases.PlayAgain,
]);

const Player = Schema.Literals(PLAYERS);
const Command = Schema.Union([
  Schema.TaggedStruct("Random", { player: Player, action: RandomAction }),
  Schema.TaggedStruct("Helpful", { player: Player, correct: Schema.Boolean }),
  Schema.TaggedStruct("Tick", {}),
]);
type Command = typeof Command.Type;

interface Move {
  readonly actor: Actor;
  readonly action: BoardAction;
}

const host = (action: BoardAction): Move => ({ actor: actor(HOST), action });

const firstOpenCell = (state: Extract<BoardState, { readonly _tag: "Picking" }>) => {
  for (let theme = 0; theme < 5; theme++) {
    for (let row = 0; row < 5; row++) {
      const played = state.table.played.some((cell) => cell.theme === theme && cell.row === row);
      if (!played) return { theme, row };
    }
  }
  return { theme: 0, row: 0 };
};

// A move the phase accepts, so scripts reach the late phases as well as the early ones.
const helpfulMove = (state: BoardState, player: string, correct: boolean): Move =>
  BoardState.match(state, {
    Setup: () => host(act.begin),
    Picking: (picking) => host(act.pick(firstOpenCell(picking))),
    Gifting: (gifting) =>
      host(act.gift(CONTESTANTS.find((id) => id !== gifting.table.chooserId) ?? "")),
    Bidding: () => ({ actor: actor(player), action: act.passBid }),
    Reading: () => ({ actor: actor(player), action: act.buzz }),
    Buzzing: () => ({ actor: actor(player), action: act.buzz }),
    Answering: () => host(act.judge(correct)),
    Typing: (typing) => ({ actor: actor(typing.responderId), action: act.submit("Fridge") }),
    Checking: () => host(act.reveal),
    Voting: () => ({ actor: actor(player), action: act.vote(correct) }),
    Unanswered: () => host(act.reveal),
    Revealed: () => host(act.continue),
    FinalWagers: () => ({ actor: actor(player), action: act.wager(0) }),
    FinalAnswers: () => ({ actor: actor(player), action: act.answerFinal("Bell") }),
    FinalJudging: () => host(act.judgeFinal(correct)),
    GameOver: () => host(act.playAgain),
  });

const tickMove = (state: BoardState): Move | undefined => {
  const clock = (action: BoardAction): Move => ({ actor: CLOCK, action });
  switch (state._tag) {
    case "Reading":
      return clock(cases.BuzzersOpen.make({ at: state.opensAt }));
    case "Buzzing":
      return clock(cases.BuzzWindowClosed.make({ at: state.closesAt }));
    case "Bidding":
      return clock(cases.BidsClosed.make({ at: state.closesAt }));
    case "FinalWagers":
      return clock(cases.WagersClosed.make({ at: state.closesAt }));
    case "FinalAnswers":
      return clock(cases.FinalAnswersClosed.make({ at: state.closesAt }));
    default:
      return undefined;
  }
};

const moveFor = (state: BoardState, command: Command): Move | undefined => {
  if (command._tag === "Tick") return tickMove(state);
  if (command._tag === "Helpful") return helpfulMove(state, command.player, command.correct);
  return { actor: actor(command.player), action: command.action };
};

/** Random play: any player's action, a move the phase accepts, or the clock falling due. */
export const scripts = Arbitrary.array(Arbitrary.schema(Command), {
  maxLength: MAX_SCRIPT_LENGTH,
});

/** Plays a script from setup and checks every state it reaches. */
export const everyStateHolds =
  (check: (state: BoardState) => boolean) => (script: ReadonlyArray<Command>) => {
    let state = setup();
    let now = context().now;
    for (const command of script) {
      now += STEP_MS;
      const move = moveFor(state, command);
      if (move !== undefined) {
        const result = Board.transition(state, move, context({ now }));
        if (Result.isSuccess(result)) state = result.success.state;
      }
      if (!check(state)) return false;
    }
    return true;
  };
