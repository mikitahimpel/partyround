import type { WhoAmIModel } from "@partyround/game-who-am-i";
import type { Player, Role } from "@partyround/schema";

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

/** The model's round counts from zero; people count from one. */
export const displayRound = (model: WhoAmIModel) => model.round + 1;

export const assignmentOf = (table: WhoAmITable): Role | undefined =>
  table.model.roles.find((role) => role.createdBy === table.userId);

export const hasWritten = (role: Role) => role.name !== null && role.name.length > 0;

export const writtenCount = (roles: ReadonlyArray<Role>) => roles.filter(hasWritten).length;

export const isWriterDone = (roles: ReadonlyArray<Role>, playerId: string) =>
  roles.some((role) => role.createdBy === playerId && hasWritten(role));

export const isGuessedBy = (roles: ReadonlyArray<Role>, playerId: string) =>
  roles.some((role) => role.createdTo === playerId && role.isGuessed);

export const tileStateOf = (role: Role, finished: boolean): RoleTileState => {
  if (role.isGuessed) return "guessed";
  if (role.name === null) return "hidden";
  return finished ? "not-guessed" : "in-play";
};
