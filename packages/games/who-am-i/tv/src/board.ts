import { projectWhoAmIClient, type WhoAmIModel, type WhoAmIView } from "@partyround/game-who-am-i";
import type { Role } from "@partyround/schema";
import { Board, seatRow, type BoardMark, type Seats } from "@partyround/tv-ui/model";

// The TV watches as nobody, so no projection treats any player as "me".
const NOBODY = "";

export const tvModel = (view: WhoAmIView, seats: Seats): WhoAmIModel =>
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

/** Who Am I has no points: the board shows who has guessed and whose turn it is. */
export const whoAmIBoard = (view: WhoAmIView, seats: Seats): Board => {
  if (view._tag === "Writing") {
    return Board.Empty();
  }
  const model = tvModel(view, seats);
  const rows = model.roles.map((role) => ({
    ...seatRow(seats, role.createdTo),
    points: null,
    mark: markOf(role, model.turnRole),
  }));
  return Board.Progress({ rows });
};
