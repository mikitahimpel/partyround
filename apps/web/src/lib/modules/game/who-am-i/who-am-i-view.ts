import type { WhoAmIModel } from "@partyround/game-who-am-i";
import type { Player, Role } from "@partyround/schema";
import { rankByScore } from "@partyround/game-core";
import type { RankedStanding } from "$lib/modules/game/core";

export type WhoAmIStatus = "planning" | "playing" | "round-ended" | "finished";

/** The table as the screens see it: names resolved, the turn and the viewer known. */
export interface WhoAmITable {
  readonly model: WhoAmIModel;
  readonly players: ReadonlyArray<Player>;
  readonly userId: string;
  readonly nameOf: (playerId: string) => string;
}

export type RoleTileState = "hidden" | "in-play" | "guessed" | "not-guessed";

export const makeTable = (
  model: WhoAmIModel,
  players: ReadonlyArray<Player>,
  userId: string,
): WhoAmITable => {
  const names = new Map(players.map((player) => [player.userId, player.displayName] as const));
  return { model, players, userId, nameOf: (playerId) => names.get(playerId) ?? playerId };
};

// The game numbers rounds from one, as people do, so the round is shown as it is.
export const displayRound = (model: WhoAmIModel) => model.round;

export const assignmentOf = (table: WhoAmITable): Role | undefined =>
  table.model.roles.find((role) => role.createdBy === table.userId);

export const isWriterDone = (model: WhoAmIModel, playerId: string) =>
  model.writers.includes(playerId);

export const isGuessedBy = (roles: ReadonlyArray<Role>, playerId: string) =>
  roles.some((role) => role.createdTo === playerId && role.isGuessed);

export const tileStateOf = (role: Role, finished: boolean): RoleTileState => {
  if (role.isGuessed) return "guessed";
  if (role.name === null) return "hidden";
  return finished ? "not-guessed" : "in-play";
};

export interface GuessLabels {
  readonly guessed: string;
  readonly notGuessed: string;
}

const GUESSED_SCORE = 1;
const NOT_GUESSED_SCORE = 0;

/** Who Am I has no points: everyone who guessed shares first place, the rest the next one. */
export const finalStandings = (
  table: WhoAmITable,
  labels: GuessLabels,
): ReadonlyArray<RankedStanding> =>
  rankByScore(
    table.players.map((player) => {
      const guessed = isGuessedBy(table.model.roles, player.userId);
      return {
        id: player.userId,
        name: player.displayName,
        score: guessed ? GUESSED_SCORE : NOT_GUESSED_SCORE,
        scoreText: guessed ? labels.guessed : labels.notGuessed,
        isYou: player.userId === table.userId,
      };
    }),
  );
