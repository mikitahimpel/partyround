import type { Localized } from "@partyround/schema";
import {
  Block,
  Footer,
  HeadingAside,
  seatNameOf,
  signedPoints,
  StageScreen,
  type GridColumn,
  type Heading,
  type HeadingProp,
  type PlayerToken,
  type PropName,
  type ResultRow,
  type Scene,
  type Standings,
} from "@partyround/game-sdk/screen";
import { BID_NAME, GIFT_NAME } from "../name";
import type { Special } from "../schema/question-set";
import type { Attempt, Cell } from "../schema/state";
import { BoardView, type CellIntro, type Prompt, type PublicBoard } from "../view/view-schema";
import { boardStandings } from "./standings";

// A verdict in the final moves the wager: up when right, down when wrong.
const signedFor = (correct: boolean, wager: number) => signedPoints(correct ? wager : -wager);

type UiLocale = Scene["locale"];
type View<Tag extends BoardView["_tag"]> = Extract<BoardView, { readonly _tag: Tag }>;

interface BoardCopy {
  readonly gettingReady: string;
  readonly round: (round: number) => string;
  readonly final: string;
  readonly gameOver: string;
  readonly setTitle: (title: string) => string;
  readonly setDetail: string;
  readonly picks: (name: string) => string;
  readonly pickDetail: string;
  readonly giftTitle: (name: string) => string;
  readonly giftDetail: string;
  readonly bidTitle: string;
  readonly bidDetail: string;
  readonly bidCount: (done: number, total: number) => string;
  readonly getReady: string;
  readonly buzzNow: string;
  readonly answers: (name: string, stake: number) => string;
  readonly timeUp: string;
  readonly nobodyScored: string;
  readonly wagerTitle: (theme: string) => string;
  readonly wagerDetail: string;
  readonly wagerCount: (done: number, total: number) => string;
  readonly answerCount: (done: number, total: number) => string;
  readonly judging: string;
  readonly finalScores: string;
  readonly noFinal: string;
  readonly verdictNote: (correct: boolean, wager: number) => string;
  readonly bidCell: (theme: string, value: number) => string;
  readonly emptyResponse: string;
  readonly review: (current: number, total: number) => string;
}

const copy: Localized<BoardCopy> = {
  en: {
    gettingReady: "Getting ready",
    round: (round) => `Round ${round}`,
    final: "Final",
    gameOver: "Game over",
    setTitle: (title) => title,
    setDetail: "The host is about to open the board.",
    picks: (name) => `${name} picks a question`,
    pickDetail: "Choose a theme and a value.",
    giftTitle: (name) => `${GIFT_NAME.en}! ${name} hands this question on`,
    giftDetail: "Whoever gets it answers alone.",
    bidTitle: `${BID_NAME.en}! Who wants this question?`,
    bidDetail: "Bids are sealed. The highest answers alone.",
    bidCount: (done, total) => `${done} of ${total} have bid`,
    getReady: "Get ready: buzzers open in a moment",
    buzzNow: "Buzz in!",
    answers: (name, stake) => `${name} answers for ${stake}`,
    timeUp: "Time is up",
    nobodyScored: "Nobody got this one",
    wagerTitle: (theme) => `Final: ${theme}`,
    wagerDetail: "Players with points are wagering in secret.",
    wagerCount: (done, total) => `${done} of ${total} have wagered`,
    answerCount: (done, total) => `${done} of ${total} have answered`,
    judging: "The host judges the final answers",
    finalScores: "Final scores",
    noFinal: "Nobody had points for the final",
    verdictNote: (correct, wager) =>
      `${correct ? "Right" : "Wrong"} · ${signedFor(correct, wager)}`,
    bidCell: (theme, value) => `${theme} · worth ${value}`,
    emptyResponse: "No answer",
    review: (current, total) => `Going through the answers · ${current} of ${total}`,
  },
  ru: {
    gettingReady: "Готовимся",
    round: (round) => `Раунд ${round}`,
    final: "Финал",
    gameOver: "Игра окончена",
    setTitle: (title) => title,
    setDetail: "Ведущий вот-вот откроет табло.",
    picks: (name) => `${name} выбирает вопрос`,
    pickDetail: "Тема и стоимость.",
    giftTitle: (name) => `${GIFT_NAME.ru}! ${name} отдаёт вопрос`,
    giftDetail: "Кто его получит, отвечает один.",
    bidTitle: `${BID_NAME.ru}! Кто сыграет этот вопрос?`,
    bidDetail: "Ставки тайные. Отвечает тот, кто поставил больше.",
    bidCount: (done, total) => `Ставки: ${done} из ${total}`,
    getReady: "Внимание: кнопки скоро откроются",
    buzzNow: "Жмите!",
    answers: (name, stake) => `${name} отвечает за ${stake}`,
    timeUp: "Время вышло",
    nobodyScored: "Этот вопрос никто не взял",
    wagerTitle: (theme) => `Финал: ${theme}`,
    wagerDetail: "Игроки с очками тайно делают ставки.",
    wagerCount: (done, total) => `Ставки: ${done} из ${total}`,
    answerCount: (done, total) => `Ответы: ${done} из ${total}`,
    judging: "Ведущий проверяет ответы финала",
    finalScores: "Итоги",
    noFinal: "До финала никто не дошёл с очками",
    verdictNote: (correct, wager) =>
      `${correct ? "Верно" : "Неверно"} · ${signedFor(correct, wager)}`,
    bidCell: (theme, value) => `${theme} · стоимость ${value}`,
    emptyResponse: "Без ответа",
    review: (current, total) => `Разбор · ${current} из ${total}`,
  },
};

const specialName = (special: Special, locale: UiLocale) =>
  special === "gift" ? GIFT_NAME[locale] : BID_NAME[locale];

const cellLine = (intro: Omit<CellIntro, "cell">, locale: UiLocale) => {
  const special = intro.special === null ? "" : ` · ${specialName(intro.special, locale)}`;
  return `${intro.theme} · ${intro.value}${special}`;
};

/** What the stage is about, after the game's name in the header. */
export const boardEyebrow = (view: BoardView, locale: UiLocale): string => {
  const text = copy[locale];
  const onCell = (board: PublicBoard, intro: CellIntro) =>
    `${text.round(board.round)} · ${cellLine(intro, locale)}`;
  return BoardView.match(view, {
    Setup: () => text.gettingReady,
    Picking: ({ board }) => text.round(board.round),
    Gifting: ({ board, intro }) => onCell(board, intro),
    Bidding: ({ board, intro }) => onCell(board, intro),
    Reading: ({ board, prompt }) => onCell(board, prompt),
    Buzzing: ({ board, prompt }) => onCell(board, prompt),
    Answering: ({ board, prompt }) => onCell(board, prompt),
    Unanswered: ({ board, prompt }) => onCell(board, prompt),
    Revealed: ({ board, prompt }) => onCell(board, prompt),
    FinalWagers: () => text.final,
    FinalAnswers: () => text.final,
    FinalJudging: () => text.final,
    GameOver: () => text.gameOver,
  });
};

const sameCell = (left: Cell, right: Cell | null) =>
  right !== null && left.theme === right.theme && left.row === right.row;

/**
 * The board: every theme over its values, spent cells empty, the cell in play lit, and the
 * scores beside it while a player chooses.
 */
export const gridOf = (board: PublicBoard, picked: Cell | null, standings?: Standings): Block =>
  Block.Grid({
    ...(standings === undefined ? {} : { standings }),
    columns: board.themes.map((theme, themeIndex): GridColumn => ({
      title: theme.title,
      cells: theme.cells.map((cell, row) => ({
        label: String(cell.value),
        state: sameCell({ theme: themeIndex, row }, picked)
          ? "picked"
          : cell.played
            ? "played"
            : "open",
      })),
    })),
  });

// Board's props: its own board, the buzzer while a question is up, the paddle for a stake.
const BOARD_PROP: PropName = "board-stage";
const QUESTION_PROP: HeadingProp = { name: "buzzer-tiles", size: "compact" };
const STAKE_PROP: HeadingProp = { name: "bid-paddle", size: "compact" };

const heading = (
  title: string,
  detail: string,
  aside: Heading["aside"],
  prop?: HeadingProp,
): Heading => ({
  prop,
  title,
  scale: "headline",
  lines: 3,
  detail,
  aside,
});

const timer = (endsAt: number) => HeadingAside.Timer({ endsAt, size: "medium" });

const pictureOf = (prompt: Omit<Prompt, "cell">) =>
  prompt.image === undefined ? [] : [HeadingAside.Picture({ image: prompt.image, size: "medium" })];

const tokensOf = (
  playerIds: ReadonlyArray<string>,
  lit: ReadonlyArray<string>,
): ReadonlyArray<PlayerToken> =>
  playerIds.map((playerId) => ({ playerId, lit: lit.includes(playerId) }));

const contestantsOf = (view: { readonly scores: ReadonlyArray<{ readonly playerId: string }> }) =>
  view.scores.map((score) => score.playerId);

const awardsOf = (attempts: ReadonlyArray<Attempt>, locale: UiLocale) =>
  Footer.Awards({ awards: attempts, empty: copy[locale].nobodyScored });

const questionHeading = (prompt: Omit<Prompt, "cell">, locale: UiLocale, aside: Heading["aside"]) =>
  heading(
    prompt.question,
    cellLine(prompt, locale),
    [...pictureOf(prompt), ...aside],
    QUESTION_PROP,
  );

const pickingScreen = (view: View<"Picking">, scene: Scene) => {
  const text = copy[scene.locale];
  const chooser = seatNameOf(scene.seats, view.chooserId, scene.locale);
  return StageScreen.Play({
    heading: { title: text.picks(chooser), scale: "title", detail: text.pickDetail, aside: [] },
    body: [gridOf(view.board, null, boardStandings(view, scene.seats))],
    footer: undefined,
  });
};

const giftingScreen = (view: View<"Gifting">, scene: Scene) => {
  const text = copy[scene.locale];
  const chooser = seatNameOf(scene.seats, view.chooserId, scene.locale);
  return StageScreen.Play({
    heading: heading(text.giftTitle(chooser), text.giftDetail, []),
    body: [gridOf(view.board, view.intro.cell, boardStandings(view, scene.seats))],
    footer: undefined,
  });
};

const biddingScreen = (view: View<"Bidding">, scene: Scene) => {
  const text = copy[scene.locale];
  const contestants = contestantsOf(view);
  return StageScreen.Play({
    heading: heading(text.bidTitle, text.bidDetail, [timer(view.closesAt)], STAKE_PROP),
    // The bidders' tokens fill the footer, so the cell stands alone rather than the whole board.
    body: [Block.Placard({ text: text.bidCell(view.intro.theme, view.intro.value) })],
    footer: Footer.Tokens({
      tokens: tokensOf(contestants, view.bidders),
      note: text.bidCount(view.bidders.length, contestants.length),
    }),
  });
};

const readingScreen = (view: View<"Reading">, scene: Scene) =>
  StageScreen.Play({
    heading: questionHeading(view.prompt, scene.locale, []),
    body: [],
    footer: Footer.Tokens({
      tokens: tokensOf(contestantsOf(view), []),
      note: copy[scene.locale].getReady,
    }),
  });

const buzzingScreen = (view: View<"Buzzing">, scene: Scene) =>
  StageScreen.Play({
    heading: questionHeading(view.prompt, scene.locale, [timer(view.closesAt)]),
    body: [],
    footer: Footer.Tokens({
      tokens: tokensOf(
        contestantsOf(view).filter((id) => !view.attempts.some((a) => a.playerId === id)),
        [],
      ),
      note: copy[scene.locale].buzzNow,
    }),
  });

const answeringScreen = (view: View<"Answering">, scene: Scene) => {
  const responder = seatNameOf(scene.seats, view.responderId, scene.locale);
  return StageScreen.Play({
    heading: questionHeading(view.prompt, scene.locale, []),
    body: [Block.Placard({ text: copy[scene.locale].answers(responder, view.stake) })],
    footer: view.attempts.length === 0 ? undefined : awardsOf(view.attempts, scene.locale),
  });
};

const unansweredScreen = (view: View<"Unanswered">, scene: Scene) =>
  StageScreen.Play({
    heading: questionHeading(view.prompt, scene.locale, []),
    body: [Block.Placard({ text: copy[scene.locale].timeUp })],
    footer: awardsOf(view.attempts, scene.locale),
  });

const reviewOf = (view: BoardView) => (view._tag === "Setup" ? [] : (view.review ?? []));

/** How many cells the game showed, for the host to go back through once it is over. */
export const boardReviewCount = (view: BoardView): number => reviewOf(view).length;

export const boardReviewEyebrow = (view: BoardView, index: number, locale: UiLocale): string =>
  copy[locale].review(index + 1, boardReviewCount(view));

/** A played cell as it was revealed: the question, its answer and who scored. */
export const boardReviewScreen = (view: BoardView, index: number, scene: Scene): StageScreen => {
  const cell = reviewOf(view)[index];
  // An index past the review (a game that kept fewer cells) shows the game as it ended.
  if (cell === undefined) return boardScreen(view, scene);
  const prompt = { ...cell, special: null };
  return StageScreen.Play({
    heading: questionHeading(prompt, scene.locale, []),
    body: [Block.Placard({ text: cell.answer })],
    footer: awardsOf(cell.attempts, scene.locale),
  });
};

const revealedScreen = (view: View<"Revealed">, scene: Scene) =>
  StageScreen.Play({
    heading: questionHeading(view.prompt, scene.locale, []),
    body: [Block.Placard({ text: view.answer })],
    footer: awardsOf(view.attempts, scene.locale),
  });

const finalWagersScreen = (view: View<"FinalWagers">, scene: Scene) => {
  const text = copy[scene.locale];
  return StageScreen.Play({
    heading: heading(
      text.wagerTitle(view.intro.theme),
      text.wagerDetail,
      [timer(view.closesAt)],
      STAKE_PROP,
    ),
    body: [],
    footer: Footer.Tokens({
      tokens: tokensOf(view.finalists, view.wagered),
      note: text.wagerCount(view.wagered.length, view.finalists.length),
    }),
  });
};

const finalAnswersScreen = (view: View<"FinalAnswers">, scene: Scene) => {
  const text = copy[scene.locale];
  const image = view.prompt.image;
  const picture = image === undefined ? [] : [HeadingAside.Picture({ image, size: "medium" })];
  return StageScreen.Play({
    heading: heading(view.prompt.question, text.wagerTitle(view.prompt.theme), [
      ...picture,
      timer(view.closesAt),
    ]),
    body: [],
    footer: Footer.Tokens({
      tokens: tokensOf(view.finalists, view.answered),
      note: text.answerCount(view.answered.length, view.finalists.length),
    }),
  });
};

const verdictText = (response: string, locale: UiLocale) =>
  response === "" ? copy[locale].emptyResponse : response;

// Answers appear one by one as the host judges them; the rest wait face down.
const finalJudgingScreen = (view: View<"FinalJudging">, scene: Scene) => {
  const text = copy[scene.locale];
  return StageScreen.Play({
    heading: heading(view.prompt.question, text.judging, []),
    body: [
      Block.People({
        look: "pills",
        entries: view.finalists.map((playerId) => {
          const verdict = view.verdicts.find((entry) => entry.playerId === playerId);
          const note =
            verdict === undefined
              ? undefined
              : `${verdictText(verdict.response, scene.locale)} · ${text.verdictNote(verdict.correct, verdict.wager)}`;
          return { playerId, text: note, highlight: verdict?.correct ?? false };
        }),
      }),
    ],
    footer: undefined,
  });
};

// The final's question and answer head the summary; only the finalists' answers are numbered.
const gameOverScreen = (view: View<"GameOver">, scene: Scene) => {
  const text = copy[scene.locale];
  const final = view.final;
  const lead =
    final === null
      ? { text: text.noFinal, note: "" }
      : { text: final.question, note: final.answer };
  const rows = (final?.verdicts ?? []).map((verdict, index): ResultRow => {
    const name = seatNameOf(scene.seats, verdict.playerId, scene.locale);
    return {
      number: index + 1,
      text: `${name}: ${verdictText(verdict.response, scene.locale)}`,
      note: text.verdictNote(verdict.correct, verdict.wager),
      tone: verdict.correct ? "right" : "wrong",
    };
  });
  return StageScreen.Results({
    prop: BOARD_PROP,
    title: text.finalScores,
    lead,
    rows,
    standings: boardStandings(view, scene.seats),
  });
};

/** The board while players pick; the question, its answer and who scored while it is in play. */
export const boardScreen = (view: BoardView, scene: Scene): StageScreen => {
  const text = copy[scene.locale];
  return BoardView.match(view, {
    Setup: ({ set }) =>
      StageScreen.Moment({
        prop: BOARD_PROP,
        title: text.setTitle(set.title),
        detail: text.setDetail,
      }),
    Picking: (picking) => pickingScreen(picking, scene),
    Gifting: (gifting) => giftingScreen(gifting, scene),
    Bidding: (bidding) => biddingScreen(bidding, scene),
    Reading: (reading) => readingScreen(reading, scene),
    Buzzing: (buzzing) => buzzingScreen(buzzing, scene),
    Answering: (answering) => answeringScreen(answering, scene),
    Unanswered: (unanswered) => unansweredScreen(unanswered, scene),
    Revealed: (revealed) => revealedScreen(revealed, scene),
    FinalWagers: (wagers) => finalWagersScreen(wagers, scene),
    FinalAnswers: (answers) => finalAnswersScreen(answers, scene),
    FinalJudging: (judging) => finalJudgingScreen(judging, scene),
    GameOver: (over) => gameOverScreen(over, scene),
  });
};
