import { getContext, setContext } from "svelte";

/** A cell the host can pick from the keyboard or a TV remote, and what picking it does. */
export interface GridPick {
  readonly label: string;
  readonly onPick: () => void;
}

/** Looks up the pick on a Grid cell by its key ("column:row"); null leaves the cell still. */
export type GridPicks = (key: string) => GridPick | null;

const GRID_PICKS = Symbol("grid picks");
const noPicks: GridPicks = () => null;

/**
 * Gives every Grid below the host's picks. It is a getter, so the cells follow the room as it
 * moves; only a display linked to the host sets it.
 */
export const setGridPicks = (picks: () => GridPicks) => setContext(GRID_PICKS, picks);

export const useGridPicks = (): (() => GridPicks) =>
  getContext<(() => GridPicks) | undefined>(GRID_PICKS) ?? (() => noPicks);
