import { RESULTS_HOLD_MS } from "@partyround/game-sdk";
import type { WhoAmIModel } from "@partyround/game-who-am-i";
import type { Role } from "@partyround/schema";

const role = (
  createdBy: string,
  createdTo: string,
  name: string | null,
  position: number,
  isGuessed = false,
): Role => ({ createdBy, createdTo, name, position, round: 1, isGuessed });

const writingRoles: ReadonlyArray<Role> = [
  role("alice", "bob", null, 0),
  role("bob", "cara", "Lionel Messi", 1),
  role("cara", "dan", "Hayao Miyazaki", 2),
  role("dan", "eli", null, 3),
  role("eli", "fox", "Ada Lovelace", 4),
  role("fox", "alice", null, 5),
];

// Guessing hides the viewer's own card: alice wears fox's role and sees everyone else's.
const guessingRoles: ReadonlyArray<Role> = [
  role("alice", "bob", "Beyoncé", 0, true),
  role("bob", "cara", "Lionel Messi", 1),
  role("cara", "dan", "Hayao Miyazaki", 2, true),
  role("dan", "eli", "Frida Kahlo", 3),
  role("eli", "fox", "Ada Lovelace", 4),
  role("fox", "alice", null, 5),
];

const roundOverRoles: ReadonlyArray<Role> = guessingRoles.map((entry) => ({
  ...entry,
  name: entry.name ?? "Marie Curie",
  isGuessed: entry.position !== 3,
}));

const guessedIn = (roles: ReadonlyArray<Role>) => roles.filter((entry) => entry.isGuessed).length;

export const whoAmIWriting: WhoAmIModel = {
  phase: "Writing",
  round: 1,
  roles: writingRoles,
  guessedCount: 0,
  turnRole: undefined,
  isMyTurn: false,
  hasWritten: false,
  writers: ["bob", "cara", "eli"],
  lastGuess: undefined,
};

export const whoAmIWritten: WhoAmIModel = {
  ...whoAmIWriting,
  roles: writingRoles.map((entry) =>
    entry.createdBy === "alice" ? { ...entry, name: "Beyoncé" } : entry,
  ),
  hasWritten: true,
  writers: ["alice", ...whoAmIWriting.writers],
};

export const whoAmIMyTurn: WhoAmIModel = {
  phase: "Guessing",
  round: 1,
  roles: guessingRoles,
  guessedCount: guessedIn(guessingRoles),
  turnRole: guessingRoles[5],
  isMyTurn: true,
  hasWritten: true,
  writers: guessingRoles.map((entry) => entry.createdBy),
  lastGuess: undefined,
};

export const whoAmITheirTurn: WhoAmIModel = {
  ...whoAmIMyTurn,
  turnRole: guessingRoles[1],
  isMyTurn: false,
};

// bob guessed wrong, and the turn passed to alice, the viewer.
export const whoAmIMissed: WhoAmIModel = {
  ...whoAmIMyTurn,
  lastGuess: {
    number: 3,
    playerId: "bob",
    playerName: "bob",
    guess: "Napoleon",
    isRight: false,
    isMine: false,
  },
};

// alice, the viewer, guessed her own role; the turn moved on to bob.
const hitRoles: ReadonlyArray<Role> = guessingRoles.map((entry) =>
  entry.createdTo === "alice" ? { ...entry, name: "Marie Curie", isGuessed: true } : entry,
);

export const whoAmIHit: WhoAmIModel = {
  ...whoAmITheirTurn,
  roles: hitRoles,
  guessedCount: guessedIn(hitRoles),
  lastGuess: {
    number: 4,
    playerId: "alice",
    playerName: "alice",
    guess: "Marie Curie",
    isRight: true,
    isMine: true,
  },
};

export const whoAmIRoundOver: WhoAmIModel = {
  phase: "RoundOver",
  round: 1,
  roles: roundOverRoles,
  guessedCount: guessedIn(roundOverRoles),
  turnRole: undefined,
  isMyTurn: false,
  hasWritten: true,
  writers: roundOverRoles.map((entry) => entry.createdBy),
  lastGuess: undefined,
};

/** The round just over; the host's Next round still counts down from when the preview loads. */
export const whoAmIRoundOverHeld: WhoAmIModel = {
  ...whoAmIRoundOver,
  heldUntil: Date.now() + RESULTS_HOLD_MS,
};
