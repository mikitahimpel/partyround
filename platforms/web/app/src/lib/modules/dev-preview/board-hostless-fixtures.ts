import { type BoardModel, type Person } from "@partyround/game-board";
import {
  ANSWER_WINDOW_MS,
  HostlessStage,
  VOTE_WINDOW_MS,
  type HostlessQuestion,
} from "$lib/modules/game/board";
import { boardBuzzing, boardReading, boardReadingHost, boardSetup } from "./board-fixtures";

// A game without a host, until the engine plays one: the real question of the preview game, in
// the stages docs/board-hostless.md gives it. Bob views; Cara answered.
const STARTED_AT = Date.now();

type Question = Extract<BoardModel, { readonly _tag: "Question" }>;

const question = (model: BoardModel): Question => {
  if (model._tag !== "Question") throw new Error("The preview game is not on a question");
  return model;
};

const reading = question(boardReading);
const STAKE = reading.prompt.value;
// The set's own answer, as the host would see it; the table typed it loosely.
const ANSWER = question(boardReadingHost).answer ?? "";
const RESPONSE = `${ANSWER.toLowerCase()}!`;
const WRONG_RESPONSE = "Seven";
const buzzing = question(boardBuzzing);
const personOf = (name: string, isYou: boolean): Person => ({ id: name, name, isYou });
const you = personOf("Bob", true);
const cara = personOf("Cara", false);

const hostless = (
  base: Question,
  stage: HostlessQuestion["stage"],
  answer: string | null = null,
): HostlessQuestion => ({
  _tag: "HostlessQuestion",
  prompt: base.prompt,
  stage,
  scores: base.scores,
  role: "contestant",
  answer,
  attempts: base.attempts,
  buzzer: base.buzzer,
  isCreator: false,
});

const voting = (responder: Person, canVote: boolean) =>
  HostlessStage.Voting({
    responder,
    stake: STAKE,
    response: RESPONSE,
    closesAt: STARTED_AT + VOTE_WINDOW_MS,
    voters: 3,
    tally: { accept: 1, reject: 0 },
    ownVote: null,
    canVote,
  });

export const boardSetupHostless = { ...boardSetup, host: "none" as const };
export const boardReadingHostless = { ...hostless(reading, reading.stage), isCreator: true };
export const boardBuzzingHostless = hostless(buzzing, buzzing.stage);
export const boardTypingHostless = hostless(
  reading,
  HostlessStage.Typing({
    responder: you,
    stake: STAKE,
    solo: false,
    closesAt: STARTED_AT + ANSWER_WINDOW_MS,
  }),
);
export const boardTypingOtherHostless = hostless(
  reading,
  HostlessStage.Typing({
    responder: cara,
    stake: STAKE,
    solo: false,
    closesAt: STARTED_AT + ANSWER_WINDOW_MS,
  }),
);
export const boardCheckingHostless = hostless(
  reading,
  HostlessStage.Checking({ responder: cara, stake: STAKE, response: RESPONSE }),
);
export const boardVotingHostless = hostless(reading, voting(cara, true), ANSWER);
export const boardVotedHostless = hostless(reading, voting(you, false));
export const boardVerdictHostless = hostless(
  reading,
  HostlessStage.Verdict({
    verdict: {
      player: cara,
      response: RESPONSE,
      correct: true,
      points: STAKE,
      by: "vote",
      tally: { accept: 2, reject: 1 },
    },
    holdsUntil: STARTED_AT + 5_000,
  }),
  ANSWER,
);
export const boardVerdictWrongHostless = hostless(
  reading,
  HostlessStage.Verdict({
    verdict: {
      player: cara,
      response: WRONG_RESPONSE,
      correct: false,
      points: -STAKE,
      by: "ai",
      tally: null,
    },
    holdsUntil: STARTED_AT + 5_000,
  }),
  ANSWER,
);
