import { describe, expect, it } from "vitest";
import { Board } from "../definition";
import { builtInSet } from "../sets";
import type { BoardState } from "../schema/state";
import {
  act,
  answering,
  applyOk,
  bidding,
  buzzing,
  CONTESTANTS,
  finalAnswers,
  finalJudging,
  finalWagers,
  gameOver,
  gifting,
  HOST,
  PLAIN_ANSWER,
  picking,
  reading,
  revealed,
  unanswered,
  typing,
  checking,
  voting,
  UNMATCHED,
  setup,
} from "../fixtures.test-support";

const SET = builtInSet("en");
// Every built-in set ends on a final.
const FINAL_ANSWER = SET.final?.answer ?? "";
const EVERY_ANSWER = [
  ...SET.rounds.flatMap((round) =>
    round.themes.flatMap((theme) => theme.questions.map((question) => question.answer)),
  ),
  FINAL_ANSWER,
];
const UNPICKED_QUESTION = SET.rounds[0].themes[4].questions[4].question;

const audienceViews = (state: BoardState) => [
  Board.projectDisplay(state),
  ...CONTESTANTS.map((player) => Board.projectPlayer(state, player)),
];

const leaks = (view: unknown, secret: string) => JSON.stringify(view).includes(secret);

const beforeReveal: ReadonlyArray<readonly [string, () => BoardState]> = [
  ["picking", picking],
  ["gifting", gifting],
  ["bidding", bidding],
  ["reading", () => reading()],
  ["buzzing", () => buzzing()],
  ["answering", () => answering()],
  ["out of time", unanswered],
  ["wagering", finalWagers],
  ["writing final answers", finalAnswers],
];

describe("Board projections", () => {
  it.each(beforeReveal)("show no answer to players or the screen while %s", (_, make) => {
    const state = make();
    for (const view of audienceViews(state)) {
      expect(EVERY_ANSWER.filter((answer) => leaks(view, `"${answer}"`))).toEqual([]);
    }
  });

  it("never shows a question before it is picked", () => {
    const views = [picking(), buzzing(), revealed()].flatMap(audienceViews);
    expect(views.some((view) => leaks(view, UNPICKED_QUESTION))).toBe(false);
  });

  it("gives the host the answer to judge with", () => {
    const view = Board.projectPlayer(answering(), HOST);
    expect(view).toMatchObject({ _tag: "Answering", answer: PLAIN_ANSWER });
  });

  it("shows the answer to everyone once it is revealed", () => {
    for (const view of audienceViews(revealed())) {
      expect(view).toMatchObject({ _tag: "Revealed", answer: PLAIN_ANSWER });
    }
  });

  it("keeps a gift or bid question hidden until someone must answer it", () => {
    const giftQuestion = SET.rounds[0].themes[2].questions[2].question;
    expect(audienceViews(gifting()).some((view) => leaks(view, giftQuestion))).toBe(false);
  });

  it("seals each bid: a player sees only their own", () => {
    const state = applyOk(bidding(), "ana", act.bid(500));
    expect(Board.projectPlayer(state, "ana")).toMatchObject({ ownBid: { amount: 500 } });
    for (const view of [Board.projectDisplay(state), Board.projectPlayer(state, "ben")]) {
      expect(view).toMatchObject({ bidders: ["ana"] });
      expect(view).not.toHaveProperty("ownBid");
    }
    expect(Board.projectPlayer(state, HOST)).not.toHaveProperty("ownBid");
  });

  it("seals final wagers and answers until each is judged", () => {
    const writing = applyOk(finalAnswers(), "ana", act.answerFinal("Bell"));
    expect(Board.projectPlayer(writing, "ana")).toMatchObject({
      own: { wager: 500, response: "Bell" },
    });
    expect(leaks(Board.projectPlayer(writing, "ben"), "Bell")).toBe(false);
    expect(leaks(Board.projectDisplay(writing), "Bell")).toBe(false);

    const judging = finalJudging();
    expect(Board.projectPlayer(judging, HOST)).toMatchObject({
      upcoming: { playerId: "ben", response: "Edison", wager: 100 },
    });
    expect(leaks(Board.projectDisplay(judging), "Edison")).toBe(false);
    expect(leaks(Board.projectDisplay(judging), "Bell")).toBe(false);

    const judgedBen = applyOk(judging, HOST, act.judgeFinal(false));
    expect(leaks(Board.projectDisplay(judgedBen), "Edison")).toBe(true);
    expect(leaks(Board.projectDisplay(judgedBen), '"Bell"')).toBe(false);
  });

  it("shows every final answer and the right one when the game is over", () => {
    const view = Board.projectDisplay(gameOver());
    expect(view).toMatchObject({ _tag: "GameOver", final: { answer: FINAL_ANSWER } });
  });
});

describe("A game without a host", () => {
  const [ana = "", ben = "", cleo = ""] = CONTESTANTS;

  it("shows the creator no answer while a typed answer is open", () => {
    const view = Board.projectPlayer(typing(ana), HOST);
    expect(view).toMatchObject({ _tag: "Typing", hosted: false, responderId: ana });
    expect(JSON.stringify(view)).not.toContain(PLAIN_ANSWER);
  });

  it("shows everyone the response once it is sent", () => {
    expect(Board.projectDisplay(checking(ana))).toMatchObject({
      _tag: "Checking",
      response: UNMATCHED,
    });
  });

  it("gives the voters the right answer, and the responder and the TV only the count", () => {
    const state = voting(ana);
    expect(Board.projectPlayer(state, ben)).toMatchObject({ answer: PLAIN_ANSWER });
    expect(Board.projectPlayer(state, cleo)).toMatchObject({ voted: [] });
    expect(Board.projectPlayer(state, ana)).not.toHaveProperty("answer");
    expect(Board.projectDisplay(state)).not.toHaveProperty("answer");
  });

  it("names who judges on the setup screen", () => {
    expect(Board.projectPlayer(setup(), HOST)).toMatchObject({ _tag: "Setup", host: "person" });
    const chosen = applyOk(setup(), HOST, act.setHost("none"));
    expect(Board.projectPlayer(chosen, HOST)).toMatchObject({ _tag: "Setup", host: "none" });
  });
});
