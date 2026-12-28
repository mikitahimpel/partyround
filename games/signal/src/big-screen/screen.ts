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

type Sending = typeof SignalView.cases.Sending.Type;
type Revealing = typeof SignalView.cases.Revealing.Type;
type RoundOver = typeof SignalView.cases.RoundOver.Type;
type Round = Sending["round"];

const NOBODY_SCORED = "Nobody found it this time";

const roundLabel = (round: Round) => `Round ${round.number} of ${round.totalRounds}`;

/** What the stage is about, after "Signal ·" in the header. */
export const signalEyebrow = (view: SignalView): string =>
  SignalView.match(view, {
    Choosing: () => "Choosing a deck",
    Sending: ({ round }) => roundLabel(round),
    Revealing: ({ round, shown }) => `${roundLabel(round)} · clue ${shown} of ${CLUES_PER_ROUND}`,
    RoundOver: ({ round }) => `${roundLabel(round)} · answer`,
    GameOver: () => "Game over",
  });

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

export const lockedLabel = (tokens: ReadonlyArray<PlayerToken>): string =>
  `${tokens.filter((token) => token.lit).length} of ${tokens.length} locked in`;

/** One card per clue the sender may give, in the order they are dealt. */
export const clueSlots: ReadonlyArray<number> = Array.from(
  { length: CLUES_PER_ROUND },
  (_, index) => index,
);

/** What locking in after this clue is worth: each clue dealt makes the guess cheaper. */
export const cluePointsFor = (slot: number): number =>
  LOCK_POINTS[(slot + 1) as keyof typeof LOCK_POINTS] ?? 0;

/** Clues are dealt one by one, each worth less than the last; the rest lie face down. */
const clueCards = (clues: ReadonlyArray<string>): Block =>
  Block.Deal({
    cards: clueSlots.map((slot): DealCard => ({
      caption: `Clue ${slot + 1}`,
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

const sendingScreen = (view: Sending, seats: Seats): StageScreen => {
  const sender = seatNameOf(seats, view.round.senderId);
  return StageScreen.Play({
    heading: heading(
      `${sender} is picking clues`,
      "One of these words is the signal. Only the sender knows which.",
      timer(view.deadline),
    ),
    body: [clueCards([]), candidates(view.round.candidates)],
    footer: Footer.Tokens({
      tokens: guesserTokens(view, seats),
      note: `Waiting for ${sender}'s first clue`,
    }),
  });
};

const revealingScreen = (view: Revealing, seats: Seats): StageScreen => {
  const tokens = guesserTokens(view, seats);
  return StageScreen.Play({
    heading: heading(
      "Which word is the signal?",
      "Lock in early for more points.",
      timer(view.nextClueAt),
    ),
    body: [clueCards(view.clues), candidates(view.round.candidates)],
    footer: Footer.Tokens({ tokens, note: lockedLabel(tokens) }),
  });
};

// The signal's picture stands where the timer stood while clues were coming in.
const roundOverScreen = (view: RoundOver): StageScreen => {
  const target = view.round.candidates[view.targetIndex] ?? "";
  const picture =
    view.targetImage === undefined
      ? []
      : [HeadingAside.Picture({ image: view.targetImage, size: "medium" })];
  return StageScreen.Play({
    heading: heading(`The signal was “${target}”`, "Points for every quick guess.", picture),
    body: [clueCards(view.clues), candidates(view.round.candidates, view.targetIndex)],
    footer: Footer.Awards({
      awards: view.awards.filter((award) => award.points > 0),
      empty: NOBODY_SCORED,
    }),
  });
};

/** The words and the clues as they are dealt, then the signal and who scored. */
export const signalScreen = (view: SignalView, scene: Scene): StageScreen =>
  SignalView.match(view, {
    Choosing: ({ deck }) =>
      StageScreen.Moment({
        prop: "landing-how-run-round",
        title: `Deck: ${deck.title}`,
        detail: "The host is dealing the first words.",
      }),
    Sending: (sending) => sendingScreen(sending, scene.seats),
    Revealing: (revealing) => revealingScreen(revealing, scene.seats),
    RoundOver: roundOverScreen,
    GameOver: ({ deck }) =>
      StageScreen.Moment({
        prop: "quiz-podium-stage-cutout",
        title: "That’s the game",
        detail: `${deck.title}: final scores coming up.`,
      }),
  });
