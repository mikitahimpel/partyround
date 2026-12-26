import type { WhoAmIView } from "@partyround/game-who-am-i";
import type { Role } from "@partyround/schema";
import { demoPlayerIds } from "@partyround/tv-ui/demo";
import type { TvDemoBeat } from "@partyround/tv-ui/model";

const ROUND = 1;
const NAMES = ["Frida Kahlo", "Batman", "Marie Curie", "Shrek", "Beyoncé"];

const roleOf = (holder: string, position: number): Role => ({
  createdBy: demoPlayerIds[(position + 1) % demoPlayerIds.length] ?? holder,
  createdTo: holder,
  name: null,
  position,
  round: ROUND,
  isGuessed: false,
});

const hiddenRoles = demoPlayerIds.map(roleOf);

// Only guessed names reach the TV, exactly as `projectDisplay` sends them.
const guessedUpTo = (count: number) =>
  hiddenRoles.map((role) =>
    role.position < count ? { ...role, name: NAMES[role.position] ?? null, isGuessed: true } : role,
  );

const revealed = hiddenRoles.map((role) => ({ ...role, name: NAMES[role.position] ?? null }));

// The display learns that a card is written, never what it says.
const writtenUpTo = (count: number) =>
  hiddenRoles.map((role) => ({ ...role, written: role.position < count }));

const writingStarted: WhoAmIView = { _tag: "Writing", round: ROUND, roles: writtenUpTo(2) };
const writingAlmostDone: WhoAmIView = { _tag: "Writing", round: ROUND, roles: writtenUpTo(4) };
const firstTurn: WhoAmIView = { _tag: "Guessing", round: ROUND, roles: hiddenRoles, turn: 0 };
const laterTurn: WhoAmIView = {
  _tag: "Guessing",
  round: ROUND,
  roles: guessedUpTo(2),
  turn: 2,
};
const over: WhoAmIView = { _tag: "RoundOver", round: ROUND, roles: revealed };

export const whoAmIDemo: ReadonlyArray<TvDemoBeat<WhoAmIView>> = [
  () => writingStarted,
  () => writingAlmostDone,
  () => firstTurn,
  () => laterTurn,
  () => over,
];
