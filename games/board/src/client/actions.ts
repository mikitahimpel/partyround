import { BoardAction } from "../schema/action";
import type { QuestionSet } from "../schema/question-set";
import type { Cell } from "../schema/state";

const { cases } = BoardAction;

/** Every move a phone can send, so a screen never builds an action by hand. */
export const boardActions = {
  pickSet: (set: QuestionSet) => cases.PickSet.make({ set }),
  begin: () => cases.Begin.make({}),
  pick: (cell: Cell) => cases.PickCell.make(cell),
  gift: (to: string) => cases.Gift.make({ to }),
  buzz: () => cases.Buzz.make({}),
  bid: (amount: number) => cases.PlaceBid.make({ amount }),
  passBid: () => cases.PassBid.make({}),
  wager: (wager: number) => cases.Wager.make({ wager }),
  answerFinal: (response: string) => cases.AnswerFinal.make({ response }),
  judge: (correct: boolean) => cases.Judge.make({ correct }),
  reveal: () => cases.Reveal.make({}),
  continue: () => cases.Continue.make({}),
  continueEarly: () => cases.Continue.make({ early: true }),
  endRound: () => cases.EndRound.make({}),
  judgeFinal: (correct: boolean) => cases.JudgeFinal.make({ correct }),
  playAgain: () => cases.PlayAgain.make({}),
} as const;

/**
 * A whole amount typed into a bid or a wager, if it falls between the bounds. A screen keeps the
 * send button off until this returns a number.
 */
export const amountWithin = (text: string, minimum: number, maximum: number): number | null => {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const amount = Number(trimmed);
  return amount >= minimum && amount <= maximum ? amount : null;
};
