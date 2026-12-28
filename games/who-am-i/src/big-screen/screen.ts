import type { Role } from "@partyround/schema";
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
import { WhoAmIView } from "../view";
import { watcherModel } from "./standings";

/** What the stage is about, after "Who Am I ·" in the header. */
export const whoAmIEyebrow = (view: WhoAmIView): string =>
  WhoAmIView.match(view, {
    Writing: ({ round }) => `Round ${round} · writing`,
    Guessing: (guessing) => {
      const roles = guessing.roles;
      const guessed = roles.filter((role) => role.isGuessed).length;
      return `Round ${guessing.round} · ${guessed} of ${roles.length} guessed`;
    },
    RoundOver: ({ round }) => `Round ${round} · revealed`,
  });

/** Every writer's token, lit once their secret role is in. */
export const writerTokens = (view: WhoAmIView, seats: Seats): ReadonlyArray<PlayerToken> => {
  const writers = watcherModel(view, seats).writers;
  return seats.map((seat) => ({ playerId: seat.playerId, lit: writers.includes(seat.playerId) }));
};

export const writtenLabel = (tokens: ReadonlyArray<PlayerToken>): string =>
  `${tokens.filter((token) => token.lit).length} of ${tokens.length} written`;

/** While roles are written the screen shows who writes for whom, never the role itself. */
const pairOf = (role: Role, writers: ReadonlyArray<string>, seats: Seats): Person => {
  const written = writers.includes(role.createdBy);
  const target = seatNameOf(seats, role.createdTo);
  return {
    playerId: role.createdBy,
    text: written ? `wrote for ${target}` : `writes for ${target}`,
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

const writingScreen = (view: WhoAmIView, seats: Seats): StageScreen => {
  const model = watcherModel(view, seats);
  const tokens = writerTokens(view, seats);
  return StageScreen.Showcase({
    prop: "who-am-i-stage-cutout",
    title: "Everyone writes a secret role",
    detail: "Pick a famous name for the player shown. They will have to guess it.",
    people: model.roles.map((role) => pairOf(role, model.writers, seats)),
    footer: Footer.Tokens({ tokens, note: writtenLabel(tokens) }),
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

const guessingScreen = (view: WhoAmIView, seats: Seats): StageScreen => {
  const turn = watcherModel(view, seats).turnRole;
  const guesser = turn === undefined ? "Someone" : seatNameOf(seats, turn.createdTo);
  return rolesScreen(view, seats, {
    prop: "mystery-role-token",
    title: `${guesser} is guessing`,
    detail: "Yes-or-no questions only. Everyone else knows the answer.",
    turn,
  });
};

/** Who writes for whom, then whose turn it is to guess, then every role revealed. */
export const whoAmIScreen = (view: WhoAmIView, scene: Scene): StageScreen =>
  WhoAmIView.match(view, {
    Writing: (writing) => writingScreen(writing, scene.seats),
    Guessing: (guessing) => guessingScreen(guessing, scene.seats),
    RoundOver: (over) =>
      rolesScreen(over, scene.seats, {
        prop: "who-am-i-stage-cutout",
        title: "Every role revealed",
        detail: `Round ${over.round} is over. Who saw theirs coming?`,
        turn: undefined,
      }),
  });
