import type { WhoAmIView } from "@partyround/game-who-am-i";
import type { ImageRef, Role } from "@partyround/schema";
import { demoPictureIds, demoPlayerIds, type DisplayDemoBeat } from "@partyround/display-model";

const ROUND = 1;
const NAMES = ["Frida Kahlo", "Batman", "Marie Curie", "Shrek", "Beyoncé"];
// Some roles carry a portrait and some do not, as in a real pack.
const PORTRAITS: ReadonlyArray<ImageRef | undefined> = [
  { imageId: demoPictureIds.frida, alt: "A crown of red and yellow flowers" },
  { imageId: demoPictureIds.bat, alt: "A bat against a full moon" },
  { imageId: demoPictureIds.curie, alt: "A glowing flask" },
];

// A portrait reaches the TV with its name, exactly as `projectDisplay` sends it.
const named = (role: Role) => {
  const portrait = PORTRAITS[role.position];
  const known = { ...role, name: NAMES[role.position] ?? null };
  return portrait === undefined ? known : { ...known, image: portrait };
};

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
  hiddenRoles.map((role) => (role.position < count ? { ...named(role), isGuessed: true } : role));

const revealed = hiddenRoles.map(named);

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

export const whoAmIDemo: ReadonlyArray<DisplayDemoBeat<WhoAmIView>> = [
  () => writingStarted,
  () => writingAlmostDone,
  () => firstTurn,
  () => laterTurn,
  () => over,
];
