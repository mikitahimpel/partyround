import { Array as Arr, Order } from "effect";
import { defineClient, findSeat, type ClientContext } from "@partyround/game-sdk";
import { Board } from "../definition";
import { boardReviewOf, type BoardReviewEntry } from "./review";
import type { Attempt, Lockout, Score, Verdict } from "../schema/state";
import {
  BoardView,
  type CellIntro,
  type FinalPrompt as FinalPromptView,
  type Prompt as PromptView,
  type PublicBoard,
  type Submission,
} from "../view/view-schema";
import {
  BoardModel,
  Buzzer,
  Stage,
  type AttemptLine,
  type FinalPrompt,
  type Grid,
  type Intro,
  type OwnSubmission,
  type Person,
  type Prompt,
  type Role,
  type ScoreLine,
  type VerdictLine,
} from "./model";

type View<Tag extends BoardView["_tag"]> = Extract<BoardView, { readonly _tag: Tag }>;
type QuestionView = View<"Reading" | "Buzzing" | "Answering" | "Unanswered" | "Revealed">;

// Standings rank ties alike, so first place can be shared.
const FIRST_PLACE = 1;

const personOf = (context: ClientContext, playerId: string): Person => ({
  id: playerId,
  name: findSeat(context.seats, playerId)?.name ?? playerId,
  isYou: playerId === context.viewer,
});

const byPointsDescending = Order.mapInput(
  Order.flip(Order.Number),
  (line: ScoreLine) => line.points,
);

const scoreLines = (
  context: ClientContext,
  scores: ReadonlyArray<Score>,
  chooserId: string | null,
): ReadonlyArray<ScoreLine> =>
  Arr.sort(
    scores.map((score) => ({
      player: personOf(context, score.playerId),
      points: score.points,
      inControl: score.playerId === chooserId,
    })),
    byPointsDescending,
  );

const roleOf = (
  context: ClientContext,
  view: { readonly hostId: string; readonly scores: ReadonlyArray<Score> },
): Role => {
  if (context.viewer === view.hostId) return "host";
  const plays = view.scores.some((score) => score.playerId === context.viewer);
  return plays ? "contestant" : "watcher";
};

const pointsOf = (scores: ReadonlyArray<Score>, playerId: string) =>
  scores.find((score) => score.playerId === playerId)?.points ?? 0;

const gridOf = (board: PublicBoard): Grid => ({
  round: board.round,
  themes: board.themes.map((theme, themeIndex) => ({
    title: theme.title,
    cells: theme.cells.map((cell, row) => ({
      cell: { theme: themeIndex, row },
      value: cell.value,
      played: cell.played,
    })),
  })),
});

const introOf = (intro: CellIntro): Intro => ({
  theme: intro.theme,
  value: intro.value,
  special: intro.special,
});

const promptOf = (prompt: PromptView): Prompt => ({
  ...introOf(prompt),
  question: prompt.question,
  image: prompt.image,
});

const finalPromptOf = (prompt: FinalPromptView): FinalPrompt => ({
  theme: prompt.theme,
  question: prompt.question,
  image: prompt.image,
});

const attemptLines = (context: ClientContext, attempts: ReadonlyArray<Attempt>) =>
  attempts.map((attempt): AttemptLine => ({
    player: personOf(context, attempt.playerId),
    points: attempt.points,
  }));

const lockedUntilOf = (lockouts: ReadonlyArray<Lockout>, viewer: string) =>
  lockouts.find((lockout) => lockout.playerId === viewer)?.until ?? null;

const hasAttempted = (attempts: ReadonlyArray<Attempt>, viewer: string) =>
  attempts.some((attempt) => attempt.playerId === viewer);

const buzzerOf = (view: QuestionView, role: Role, viewer: string): Buzzer => {
  if (role !== "contestant") return Buzzer.Off();
  switch (view._tag) {
    case "Reading":
      return Buzzer.Early({
        opensAt: view.opensAt,
        lockedUntil: lockedUntilOf(view.lockouts, viewer),
      });
    case "Buzzing":
      if (hasAttempted(view.attempts, viewer)) return Buzzer.Spent();
      return Buzzer.Ready({
        closesAt: view.closesAt,
        lockedUntil: lockedUntilOf(view.lockouts, viewer),
      });
    case "Answering":
      if (view.responderId === viewer) return Buzzer.Answering();
      return hasAttempted(view.attempts, viewer) ? Buzzer.Spent() : Buzzer.Off();
    default:
      return Buzzer.Off();
  }
};

const stageOf = (context: ClientContext, view: QuestionView): Stage => {
  switch (view._tag) {
    case "Reading":
      return Stage.Reading({ opensAt: view.opensAt });
    case "Buzzing":
      return Stage.Open({ closesAt: view.closesAt });
    case "Answering":
      return Stage.Answering({
        responder: personOf(context, view.responderId),
        stake: view.stake,
        solo: view.solo,
      });
    case "Unanswered":
      return Stage.Unanswered();
    case "Revealed":
      return Stage.Revealed({ heldUntil: view.heldUntil });
  }
};

const questionModel = (context: ClientContext, view: QuestionView): BoardModel => {
  const role = roleOf(context, view);
  const isHost = role === "host";
  const stage = stageOf(context, view);
  const attempts = view._tag === "Reading" ? [] : view.attempts;
  return BoardModel.Question({
    prompt: promptOf(view.prompt),
    stage,
    scores: scoreLines(context, view.scores, view.chooserId),
    role,
    answer: view.answer ?? null,
    attempts: attemptLines(context, attempts),
    buzzer: buzzerOf(view, role, context.viewer),
    canJudge: isHost && stage._tag === "Answering",
    canReveal: isHost && canRevealIn(stage),
    canContinue: isHost && stage._tag === "Revealed",
  });
};

// The host may show the answer while nobody is answering: to skip a question, or once time is up.
const canRevealIn = (stage: Stage) =>
  stage._tag === "Reading" || stage._tag === "Open" || stage._tag === "Unanswered";

const ownSubmission = (own: Submission | undefined): OwnSubmission | null =>
  own === undefined ? null : { wager: own.wager, response: own.response ?? null };

const verdictLine = (context: ClientContext, verdict: Verdict): VerdictLine => ({
  player: personOf(context, verdict.playerId),
  response: verdict.response,
  wager: verdict.wager,
  correct: verdict.correct,
});

const finalRole = (context: ClientContext, view: { readonly hostId: string }) =>
  context.viewer === view.hostId ? "host" : "contestant";

const people = (context: ClientContext, ids: ReadonlyArray<string>) =>
  ids.map((playerId) => personOf(context, playerId));

const pickingModel = (context: ClientContext, view: View<"Picking">) => {
  const role = roleOf(context, view);
  return BoardModel.Picking({
    grid: gridOf(view.board),
    scores: scoreLines(context, view.scores, view.chooserId),
    chooser: personOf(context, view.chooserId),
    role,
    canPick: role === "host" || view.chooserId === context.viewer,
    canEndRound: role === "host",
  });
};

const giftingModel = (context: ClientContext, view: View<"Gifting">) => {
  const role = roleOf(context, view);
  const others = view.scores.filter((score) => score.playerId !== view.chooserId);
  return BoardModel.Gifting({
    intro: introOf(view.intro),
    scores: scoreLines(context, view.scores, view.chooserId),
    chooser: personOf(context, view.chooserId),
    role,
    canGift: role === "host" || view.chooserId === context.viewer,
    recipients: others.map((score) => personOf(context, score.playerId)),
  });
};

const biddingModel = (context: ClientContext, view: View<"Bidding">) => {
  const role = roleOf(context, view);
  const ownBid = view.ownBid === undefined ? null : { amount: view.ownBid.amount };
  const waiting = view.scores
    .map((score) => score.playerId)
    .filter((playerId) => !view.bidders.includes(playerId));
  return BoardModel.Bidding({
    intro: introOf(view.intro),
    scores: scoreLines(context, view.scores, view.chooserId),
    role,
    closesAt: view.closesAt,
    bidders: people(context, view.bidders),
    waiting: people(context, waiting),
    ownBid,
    canBid: role === "contestant" && ownBid === null,
    minBid: view.intro.value,
    maxBid: Math.max(view.intro.value, pointsOf(view.scores, context.viewer)),
  });
};

const finalistRole = (
  context: ClientContext,
  view: { readonly hostId: string },
  finalists: ReadonlyArray<string>,
): Role => {
  if (finalRole(context, view) === "host") return "host";
  return finalists.includes(context.viewer) ? "contestant" : "watcher";
};

export const projectBoard = (view: BoardView, context: ClientContext): BoardModel =>
  BoardView.match(view, {
    Setup: ({ set }) =>
      BoardModel.Setup({
        set,
        isHost: findSeat(context.seats, context.viewer)?.role === "host",
      }),
    Picking: (picking) => pickingModel(context, picking),
    Gifting: (gifting) => giftingModel(context, gifting),
    Bidding: (bidding) => biddingModel(context, bidding),
    Reading: (question) => questionModel(context, question),
    Buzzing: (question) => questionModel(context, question),
    Answering: (question) => questionModel(context, question),
    Unanswered: (question) => questionModel(context, question),
    Revealed: (question) => questionModel(context, question),
    FinalWagers: (wagers) => {
      const role = finalistRole(context, wagers, wagers.finalists);
      const own = ownSubmission(wagers.own);
      return BoardModel.FinalWager({
        theme: wagers.intro.theme,
        scores: scoreLines(context, wagers.scores, null),
        role,
        finalists: people(context, wagers.finalists),
        wagered: people(context, wagers.wagered),
        own,
        canWager: role === "contestant" && own === null,
        maxWager: Math.max(0, pointsOf(wagers.scores, context.viewer)),
        closesAt: wagers.closesAt,
      });
    },
    FinalAnswers: (answers) => {
      const role = finalistRole(context, answers, answers.finalists);
      const own = ownSubmission(answers.own);
      return BoardModel.FinalAnswer({
        prompt: finalPromptOf(answers.prompt),
        scores: scoreLines(context, answers.scores, null),
        role,
        finalists: people(context, answers.finalists),
        answered: people(context, answers.answered),
        own,
        canAnswer: role === "contestant" && !answers.answered.includes(context.viewer),
        answer: answers.answer ?? null,
        closesAt: answers.closesAt,
      });
    },
    FinalJudging: (judging) => {
      const role = finalistRole(context, judging, judging.finalists);
      const judged = judging.verdicts.map((verdict) => verdict.playerId);
      const upcoming =
        judging.upcoming === undefined
          ? null
          : {
              player: personOf(context, judging.upcoming.playerId),
              response: judging.upcoming.response ?? "",
              wager: judging.upcoming.wager,
            };
      return BoardModel.FinalJudging({
        prompt: finalPromptOf(judging.prompt),
        scores: scoreLines(context, judging.scores, null),
        role,
        verdicts: judging.verdicts.map((verdict) => verdictLine(context, verdict)),
        pending: people(
          context,
          judging.finalists.filter((playerId) => !judged.includes(playerId)),
        ),
        upcoming,
        own: ownSubmission(judging.own),
        answer: judging.answer ?? null,
        canJudge: role === "host" && upcoming !== null,
      });
    },
    GameOver: (over) => {
      const standings = over.standings.map((standing) => ({
        player: personOf(context, standing.playerId),
        points: standing.points,
        rank: standing.rank,
      }));
      return BoardModel.Finished({
        set: over.set,
        standings,
        winners: standings
          .filter((placing) => placing.rank === FIRST_PLACE)
          .map((placing) => placing.player),
        final:
          over.final === null
            ? null
            : {
                theme: over.final.theme,
                question: over.final.question,
                answer: over.final.answer,
                verdicts: over.final.verdicts.map((verdict) => verdictLine(context, verdict)),
              },
        isHost: context.viewer === over.hostId,
      });
    },
  });

/** What a phone draws: the moment, and every cell shown so far to look back at. */
export type BoardPhoneModel = BoardModel & { readonly review: ReadonlyArray<BoardReviewEntry> };

export const BoardClient = defineClient(Board, (view, context): BoardPhoneModel => ({
  ...projectBoard(view, context),
  review: boardReviewOf(view, context),
}));
