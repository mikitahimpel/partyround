import {
  Block,
  Footer,
  HeadingAside,
  seatNameOf,
  StageScreen,
  type Choice,
  type DealCard,
  type Heading,
  type PlayerToken,
  type Scene,
  type Seats,
} from "@partyround/game-sdk/screen";
import { CLUES_PER_ROUND, LOCK_POINTS } from "../rules";
import { SignalView } from "../view/view-schema";
import { lockedIds } from "./standings";

// The screen's language comes with the scene; this package does not depend on the schema.
type UiLocale = Scene["locale"];
type Localized<A> = Readonly<Record<UiLocale, A>>;

type Sending = typeof SignalView.cases.Sending.Type;
type Revealing = typeof SignalView.cases.Revealing.Type;
type RoundOver = typeof SignalView.cases.RoundOver.Type;
type Round = Sending["round"];

interface SignalCopy {
  readonly nobodyScored: string;
  readonly round: (round: Round) => string;
  readonly choosingDeck: string;
  readonly clueOf: (shown: number) => string;
  readonly answer: string;
  readonly gameOver: string;
  readonly locked: (lit: number, total: number) => string;
  readonly clueCaption: (number: number) => string;
  readonly sendingTitle: (sender: string) => string;
  readonly sendingDetail: string;
  readonly sendingNote: (sender: string) => string;
  readonly revealingTitle: string;
  readonly revealingDetail: string;
  readonly answerTitle: (target: string) => string;
  readonly answerDetail: string;
  readonly deckTitle: (deck: string) => string;
  readonly dealing: string;
  readonly gameOverTitle: string;
  readonly gameOverDetail: (deck: string) => string;
}

const copy: Localized<SignalCopy> = {
  en: {
    nobodyScored: "Nobody found it this time",
    round: (round) => `Round ${round.number} of ${round.totalRounds}`,
    choosingDeck: "Choosing a deck",
    clueOf: (shown) => `clue ${shown} of ${CLUES_PER_ROUND}`,
    answer: "answer",
    gameOver: "Game over",
    locked: (lit, total) => `${lit} of ${total} locked in`,
    clueCaption: (number) => `Clue ${number}`,
    sendingTitle: (sender) => `${sender} is picking clues`,
    sendingDetail: "One of these words is the signal. Only the sender knows which.",
    sendingNote: (sender) => `Waiting for ${sender}'s first clue`,
    revealingTitle: "Which word is the signal?",
    revealingDetail: "Lock in early for more points.",
    answerTitle: (target) => `The signal was “${target}”`,
    answerDetail: "Points for every quick guess.",
    deckTitle: (deck) => `Deck: ${deck}`,
    dealing: "The host is dealing the first words.",
    gameOverTitle: "That’s the game",
    gameOverDetail: (deck) => `${deck}: final scores coming up.`,
  },
  ru: {
    nobodyScored: "В этот раз никто не угадал",
    round: (round) => `Раунд ${round.number} из ${round.totalRounds}`,
    choosingDeck: "Выбираем колоду",
    clueOf: (shown) => `подсказка ${shown} из ${CLUES_PER_ROUND}`,
    answer: "ответ",
    gameOver: "Игра окончена",
    locked: (lit, total) => `Зафиксировали: ${lit} из ${total}`,
    clueCaption: (number) => `Подсказка ${number}`,
    sendingTitle: (sender) => `${sender} выбирает подсказки`,
    sendingDetail: "Одно из этих слов — сигнал. Какое, знает только сигнальщик.",
    sendingNote: (sender) => `Ждём первую подсказку: ${sender}`,
    revealingTitle: "Какое слово — сигнал?",
    revealingDetail: "Чем раньше ответ, тем больше очков.",
    answerTitle: (target) => `Сигнал — «${target}»`,
    answerDetail: "Очки за каждую быструю догадку.",
    deckTitle: (deck) => `Колода: ${deck}`,
    dealing: "Ведущий раздаёт первые слова.",
    gameOverTitle: "Игра окончена",
    gameOverDetail: (deck) => `${deck}: сейчас будут итоги.`,
  },
};

/** What the stage is about, after "Signal ·" in the header. */
export const signalEyebrow = (view: SignalView, locale: UiLocale): string => {
  const text = copy[locale];
  return SignalView.match(view, {
    Choosing: () => text.choosingDeck,
    Sending: ({ round }) => text.round(round),
    Revealing: ({ round, shown }) => `${text.round(round)} · ${text.clueOf(shown)}`,
    RoundOver: ({ round }) => `${text.round(round)} · ${text.answer}`,
    GameOver: () => text.gameOver,
  });
};

/** Everyone but the sender, lit once they lock in a guess. */
export const guesserTokens = (
  view: Sending | Revealing,
  seats: Seats,
): ReadonlyArray<PlayerToken> => {
  const locked = lockedIds(view);
  return seats
    .filter((seat) => seat.playerId !== view.round.senderId)
    .map((seat) => ({ playerId: seat.playerId, lit: locked.includes(seat.playerId) }));
};

export const lockedLabel = (tokens: ReadonlyArray<PlayerToken>, locale: UiLocale): string =>
  copy[locale].locked(tokens.filter((token) => token.lit).length, tokens.length);

/** One card per clue the sender may give, in the order they are dealt. */
export const clueSlots: ReadonlyArray<number> = Array.from(
  { length: CLUES_PER_ROUND },
  (_, index) => index,
);

/** What locking in after this clue is worth: each clue dealt makes the guess cheaper. */
export const cluePointsFor = (slot: number): number =>
  LOCK_POINTS[(slot + 1) as keyof typeof LOCK_POINTS] ?? 0;

/** Clues are dealt one by one, each worth less than the last; the rest lie face down. */
const clueCards = (clues: ReadonlyArray<string>, locale: UiLocale): Block =>
  Block.Deal({
    cards: clueSlots.map((slot): DealCard => ({
      caption: copy[locale].clueCaption(slot + 1),
      badge: `+${cluePointsFor(slot)}`,
      value: clues[slot],
    })),
  });

/** The words in play; once the round is over the signal stands out and the rest fade. */
const candidates = (words: ReadonlyArray<string>, targetIndex?: number): Block =>
  Block.Choices({
    look: "pills",
    items: words.map((word, index): Choice => ({
      id: word,
      label: word,
      tone: index,
      state: targetIndex === undefined ? "open" : index === targetIndex ? "chosen" : "faded",
    })),
  });

const heading = (title: string, detail: string, aside: Heading["aside"]): Heading => ({
  title,
  scale: "headline",
  lines: 2,
  detail,
  aside,
});

const timer = (endsAt: number) => [HeadingAside.Timer({ endsAt, size: "medium" })];

const sendingScreen = (view: Sending, seats: Seats, locale: UiLocale): StageScreen => {
  const text = copy[locale];
  const sender = seatNameOf(seats, view.round.senderId, locale);
  return StageScreen.Play({
    heading: heading(text.sendingTitle(sender), text.sendingDetail, timer(view.deadline)),
    body: [clueCards([], locale), candidates(view.round.candidates)],
    footer: Footer.Tokens({
      tokens: guesserTokens(view, seats),
      note: text.sendingNote(sender),
    }),
  });
};

const revealingScreen = (view: Revealing, seats: Seats, locale: UiLocale): StageScreen => {
  const text = copy[locale];
  const tokens = guesserTokens(view, seats);
  return StageScreen.Play({
    heading: heading(text.revealingTitle, text.revealingDetail, timer(view.nextClueAt)),
    body: [clueCards(view.clues, locale), candidates(view.round.candidates)],
    footer: Footer.Tokens({ tokens, note: lockedLabel(tokens, locale) }),
  });
};

// The signal's picture stands where the timer stood while clues were coming in.
const roundOverScreen = (view: RoundOver, locale: UiLocale): StageScreen => {
  const text = copy[locale];
  const target = view.round.candidates[view.targetIndex] ?? "";
  const picture =
    view.targetImage === undefined
      ? []
      : [HeadingAside.Picture({ image: view.targetImage, size: "medium" })];
  return StageScreen.Play({
    heading: heading(text.answerTitle(target), text.answerDetail, picture),
    body: [clueCards(view.clues, locale), candidates(view.round.candidates, view.targetIndex)],
    footer: Footer.Awards({
      awards: view.awards.filter((award) => award.points > 0),
      empty: text.nobodyScored,
    }),
  });
};

/** The words and the clues as they are dealt, then the signal and who scored. */
export const signalScreen = (view: SignalView, scene: Scene): StageScreen => {
  const text = copy[scene.locale];
  return SignalView.match(view, {
    Choosing: ({ deck }) =>
      StageScreen.Moment({
        prop: "landing-how-run-round",
        title: text.deckTitle(deck.title),
        detail: text.dealing,
      }),
    Sending: (sending) => sendingScreen(sending, scene.seats, scene.locale),
    Revealing: (revealing) => revealingScreen(revealing, scene.seats, scene.locale),
    RoundOver: (over) => roundOverScreen(over, scene.locale),
    GameOver: ({ deck }) =>
      StageScreen.Moment({
        prop: "quiz-podium-stage-cutout",
        title: text.gameOverTitle,
        detail: text.gameOverDetail(deck.title),
      }),
  });
};
