import type { Localized, Role, UiLocale } from "@partyround/schema";
import {
  Block,
  Footer,
  seatNameOf,
  StageScreen,
  type Person,
  type PlayerToken,
  type PropName,
  type Scene,
  type Seats,
} from "@partyround/game-sdk/screen";
import { WhoAmIView, type SeenGuess } from "../view";
import { watcherModel } from "./standings";

// Russian counts read as "2 из 5", so no line here needs a plural form.
const copy = {
  en: {
    writingEyebrow: (round: number) => `Round ${round} · writing`,
    guessingEyebrow: (round: number, guessed: number, total: number) =>
      `Round ${round} · ${guessed} of ${total} guessed`,
    revealedEyebrow: (round: number) => `Round ${round} · revealed`,
    written: (lit: number, total: number) => `${lit} of ${total} written`,
    wroteFor: (target: string) => `wrote for ${target}`,
    writesFor: (target: string) => `writes for ${target}`,
    writingTitle: "Everyone writes a secret role",
    writingDetail: "Pick a famous name for the player shown. They will have to guess it.",
    someone: "Someone",
    guessingTitle: (guesser: string) => `${guesser} is guessing`,
    guessingDetail: "Yes-or-no questions only. Everyone else knows the answer.",
    guessedRight: (name: string, guess: string) => `${name} is ${guess}!`,
    guessedRightPlain: (name: string) => `${name} guessed right!`,
    guessedWrong: (name: string, guess: string, next: string) =>
      `${name}: not ${guess}. Now ${next} guesses`,
    guessedWrongPlain: (name: string, next: string) => `${name} missed. Now ${next} guesses`,
    revealedTitle: "Every role revealed",
    revealedDetail: (round: number) => `Round ${round} is over. Who saw theirs coming?`,
  },
  ru: {
    writingEyebrow: (round: number) => `Раунд ${round} · пишем роли`,
    guessingEyebrow: (round: number, guessed: number, total: number) =>
      `Раунд ${round} · угадано ${guessed} из ${total}`,
    revealedEyebrow: (round: number) => `Раунд ${round} · роли раскрыты`,
    written: (lit: number, total: number) => `Готово ${lit} из ${total}`,
    wroteFor: (target: string) => `роль для ${target} готова`,
    writesFor: (target: string) => `пишет роль для ${target}`,
    writingTitle: "Все пишут тайную роль",
    writingDetail:
      "Загадайте известное имя для игрока на экране. Этому игроку предстоит его угадать.",
    someone: "Кто-то",
    guessingTitle: (guesser: string) => `Угадывает ${guesser}`,
    guessingDetail: "Только вопросы с ответом «да» или «нет». Остальные знают ответ.",
    guessedRight: (name: string, guess: string) => `${name} — это ${guess}!`,
    guessedRightPlain: (name: string) => `${name} угадывает!`,
    guessedWrong: (name: string, guess: string, next: string) =>
      `${name}: не ${guess}. Теперь угадывает ${next}`,
    guessedWrongPlain: (name: string, next: string) =>
      `${name} не угадывает. Теперь угадывает ${next}`,
    revealedTitle: "Все роли раскрыты",
    revealedDetail: (round: number) => `Раунд ${round} окончен. Кто догадался о своей роли?`,
  },
} satisfies Localized<unknown>;

/** What the stage is about, after "Who Am I ·" in the header. */
export const whoAmIEyebrow = (view: WhoAmIView, locale: UiLocale): string =>
  WhoAmIView.match(view, {
    Writing: ({ round }) => copy[locale].writingEyebrow(round),
    Guessing: (guessing) => {
      const roles = guessing.roles;
      const guessed = roles.filter((role) => role.isGuessed).length;
      return copy[locale].guessingEyebrow(guessing.round, guessed, roles.length);
    },
    RoundOver: ({ round }) => copy[locale].revealedEyebrow(round),
  });

/** Every writer's token, lit once their secret role is in. */
export const writerTokens = (view: WhoAmIView, seats: Seats): ReadonlyArray<PlayerToken> => {
  const writers = watcherModel(view, seats).writers;
  return seats.map((seat) => ({ playerId: seat.playerId, lit: writers.includes(seat.playerId) }));
};

export const writtenLabel = (tokens: ReadonlyArray<PlayerToken>, locale: UiLocale): string =>
  copy[locale].written(tokens.filter((token) => token.lit).length, tokens.length);

/** While roles are written the screen shows who writes for whom, never the role itself. */
const pairOf = (
  role: Role,
  writers: ReadonlyArray<string>,
  seats: Seats,
  locale: UiLocale,
): Person => {
  const written = writers.includes(role.createdBy);
  const target = seatNameOf(seats, role.createdTo, locale);
  return {
    playerId: role.createdBy,
    text: written ? copy[locale].wroteFor(target) : copy[locale].writesFor(target),
    highlight: written,
  };
};

/**
 * A player's secret role, "?" while hidden. The server sends a portrait only with a name the
 * room may see, so a portrait never gives a role away.
 */
const roleCardOf = (role: Role, turn: Role | undefined): Person => ({
  playerId: role.createdTo,
  text: role.name ?? undefined,
  picture: role.image,
  highlight: role === turn,
});

const writingScreen = (view: WhoAmIView, seats: Seats, locale: UiLocale): StageScreen => {
  const model = watcherModel(view, seats);
  const tokens = writerTokens(view, seats);
  return StageScreen.Showcase({
    prop: "who-am-i-stage-cutout",
    title: copy[locale].writingTitle,
    detail: copy[locale].writingDetail,
    people: model.roles.map((role) => pairOf(role, model.writers, seats, locale)),
    footer: Footer.Tokens({ tokens, note: writtenLabel(tokens, locale) }),
  });
};

type RolesScreen = {
  readonly prop: PropName;
  readonly title: string;
  readonly detail: string;
  readonly turn: Role | undefined;
};

const rolesScreen = (view: WhoAmIView, seats: Seats, screen: RolesScreen): StageScreen => {
  const roles = watcherModel(view, seats).roles;
  return StageScreen.Play({
    heading: {
      prop: { name: screen.prop, size: "hero" },
      title: screen.title,
      scale: "hero",
      detail: screen.detail,
      aside: [],
    },
    body: [
      Block.People({ look: "cards", entries: roles.map((role) => roleCardOf(role, screen.turn)) }),
    ],
    footer: undefined,
  });
};

/** How the last guess went, in the room's words; the rules line before anyone has guessed. */
const guessingDetail = (
  last: SeenGuess | undefined,
  guesser: string,
  seats: Seats,
  locale: UiLocale,
): string => {
  const words = copy[locale];
  if (last === undefined) return words.guessingDetail;
  const name = seatNameOf(seats, last.playerId, locale);
  if (last.isRight) {
    return last.guess === undefined
      ? words.guessedRightPlain(name)
      : words.guessedRight(name, last.guess);
  }
  return last.guess === undefined
    ? words.guessedWrongPlain(name, guesser)
    : words.guessedWrong(name, last.guess, guesser);
};

const guessingScreen = (
  view: Extract<WhoAmIView, { readonly _tag: "Guessing" }>,
  seats: Seats,
  locale: UiLocale,
): StageScreen => {
  const turn = watcherModel(view, seats).turnRole;
  const guesser =
    turn === undefined ? copy[locale].someone : seatNameOf(seats, turn.createdTo, locale);
  return rolesScreen(view, seats, {
    prop: "mystery-role-token",
    title: copy[locale].guessingTitle(guesser),
    detail: guessingDetail(view.lastGuess, guesser, seats, locale),
    turn,
  });
};

/** Who writes for whom, then whose turn it is to guess, then every role revealed. */
export const whoAmIScreen = (view: WhoAmIView, scene: Scene): StageScreen =>
  WhoAmIView.match(view, {
    Writing: (writing) => writingScreen(writing, scene.seats, scene.locale),
    Guessing: (guessing) => guessingScreen(guessing, scene.seats, scene.locale),
    RoundOver: (over) =>
      rolesScreen(over, scene.seats, {
        // Every role is out: the card everyone wore on their forehead.
        prop: "forehead-card",
        title: copy[scene.locale].revealedTitle,
        detail: copy[scene.locale].revealedDetail(over.round),
        turn: undefined,
      }),
  });
