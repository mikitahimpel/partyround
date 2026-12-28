import type { Role } from "@partyround/schema";
import {
  NOBODY,
  Standee,
  Standings,
  type Seats,
  type StandingMark,
} from "@partyround/game-sdk/screen";
import { projectWhoAmIClient, type WhoAmIModel } from "../client";
import type { WhoAmIView } from "../view";

export const watcherModel = (view: WhoAmIView, seats: Seats): WhoAmIModel =>
  projectWhoAmIClient(view, { viewer: NOBODY, seats });

const markOf = (role: Role, turnRole: Role | undefined): StandingMark => {
  if (role.isGuessed) {
    return "done";
  }
  if (role === turnRole) {
    return "turn";
  }
  return "none";
};

const writingStandings = (model: WhoAmIModel): Standings =>
  Standings.Progress({
    entries: model.roles.map((role) => ({
      standee: Standee.Player({ playerId: role.createdBy }),
      points: null,
      mark: model.writers.includes(role.createdBy) ? "done" : "none",
    })),
  });

/** Who Am I has no points: the board shows who has written, then who has guessed. */
export const whoAmIStandings = (view: WhoAmIView, seats: Seats): Standings => {
  const model = watcherModel(view, seats);
  if (view._tag === "Writing") {
    return writingStandings(model);
  }
  return Standings.Progress({
    entries: model.roles.map((role) => ({
      standee: Standee.Player({ playerId: role.createdTo }),
      points: null,
      mark: markOf(role, model.turnRole),
    })),
  });
};
