import { createContext, useContext } from "react";

/** A cell the host can pick from the remote: its label for VoiceOver and what a click does. */
export interface GridPick {
  readonly label: string;
  readonly preferred: boolean;
  readonly onPick: () => void;
}

/** Looks up the pick on a Grid cell by its key ("column:row"); null leaves the cell still. */
export type GridPicks = (key: string) => GridPick | null;

const noPicks: GridPicks = () => null;

/**
 * The host's picks on the stage. The app provides them on a TV linked to the host; everywhere
 * else a Grid only shows its cells.
 */
export const GridPicksContext = createContext<GridPicks>(noPicks);

export const useGridPicks = (): GridPicks => useContext(GridPicksContext);
