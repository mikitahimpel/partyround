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

const writing: WhoAmIView = { _tag: "Writing", round: ROUND, roles: hiddenRoles };
const firstTurn: WhoAmIView = { _tag: "Guessing", round: ROUND, roles: hiddenRoles, turn: 0 };
const laterTurn: WhoAmIView = {
  _tag: "Guessing",
  round: ROUND,
  roles: guessedUpTo(2),
  turn: 2,
};
const over: WhoAmIView = { _tag: "RoundOver", round: ROUND, roles: revealed };

export const whoAmIDemo: ReadonlyArray<TvDemoBeat<WhoAmIView>> = [
  () => writing,
  () => firstTurn,
  () => laterTurn,
  () => over,
];
