import { defineClient, type ClientContext } from "@partyround/game-core";
import type { Role } from "@partyround/schema";
import { WhoAmI } from "./definition";
import type { WhoAmIView } from "./view";

export interface WhoAmIModel {
  readonly phase: WhoAmIView["_tag"];
  readonly round: number;
  readonly roles: ReadonlyArray<Role>;
  readonly guessedCount: number;
  readonly turnRole: Role | undefined;
  readonly isMyTurn: boolean;
  readonly hasWritten: boolean;
}

const byPosition = (left: Role, right: Role) => left.position - right.position;

const turnOf = (view: WhoAmIView, roles: ReadonlyArray<Role>) =>
  view._tag === "Guessing" ? roles.find((role) => role.position === view.turn) : undefined;

const writtenBy = (roles: ReadonlyArray<Role>, viewer: string) =>
  roles.some((role) => role.createdBy === viewer && role.name !== null);

export const projectWhoAmIClient = (view: WhoAmIView, context: ClientContext): WhoAmIModel => {
  const roles = [...view.roles].sort(byPosition);
  const turnRole = turnOf(view, roles);
  return {
    phase: view._tag,
    round: view.round,
    roles,
    guessedCount: roles.filter((role) => role.isGuessed).length,
    turnRole,
    isMyTurn: turnRole?.createdTo === context.viewer,
    hasWritten: writtenBy(roles, context.viewer),
  };
};

export const WhoAmIClient = defineClient(WhoAmI, projectWhoAmIClient);
