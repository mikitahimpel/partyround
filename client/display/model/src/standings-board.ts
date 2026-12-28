import { Standings, type Standee, type StandingEntry } from "@partyround/game-sdk/screen";
import { Board, scoreBoard, type BoardRow } from "./board.ts";
import { seatRow, type Seats } from "./seats.ts";
import { seatColor } from "./theme/colors.ts";

const identityOf = (standee: Standee, seats: Seats) =>
  standee._tag === "Player"
    ? seatRow(seats, standee.playerId)
    : { id: standee.teamId, name: standee.name, color: seatColor(standee.tone) };

const rowOf = (entry: StandingEntry, seats: Seats): BoardRow => ({
  ...identityOf(entry.standee, seats),
  points: entry.points,
  mark: entry.mark,
});

/** A game's standings as the board every screen draws: names and colours from the seats. */
export const standingsBoard = (standings: Standings, seats: Seats): Board =>
  Standings.$match(standings, {
    Scores: ({ entries }) => scoreBoard(entries.map((entry) => rowOf(entry, seats))),
    Progress: ({ entries }) => Board.Progress({ rows: entries.map((e) => rowOf(e, seats)) }),
    Empty: () => Board.Empty(),
  });
