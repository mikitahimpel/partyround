import { projectWhoAmIClient, type WhoAmIModel, type WhoAmIView } from "@partyround/game-who-am-i";
import type { Role } from "@partyround/schema";
import { Board, seatRow, type BoardMark, type Seats } from "@partyround/display-model";

// A big screen watches as nobody, so no projection treats any player as "me".
const NOBODY = "";

export const watcherModel = (view: WhoAmIView, seats: Seats): WhoAmIModel =>
  projectWhoAmIClient(view, { viewer: NOBODY, seats });

const markOf = (role: Role, turnRole: Role | undefined): BoardMark => {
  if (role.isGuessed) {
    return "done";
  }
  if (role === turnRole) {
    return "turn";
  }
  return "none";
};

const writingBoard = (model: WhoAmIModel, seats: Seats): Board => {
  const rows = model.roles.map((role) => ({
    ...seatRow(seats, role.createdBy),
    points: null,
    mark: model.writers.includes(role.createdBy) ? ("done" as const) : ("none" as const),
  }));
  return Board.Progress({ rows });
};

/** Who Am I has no points: the board shows who has written, then who has guessed. */
export const whoAmIBoard = (view: WhoAmIView, seats: Seats): Board => {
  const model = watcherModel(view, seats);
  if (view._tag === "Writing") {
    return writingBoard(model, seats);
  }
  const rows = model.roles.map((role) => ({
    ...seatRow(seats, role.createdTo),
    points: null,
    mark: markOf(role, model.turnRole),
  }));
  return Board.Progress({ rows });
};
