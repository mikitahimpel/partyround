import { Data, Order, Array as Arr } from "effect";

export type BoardMark = "turn" | "done" | "none";

export interface BoardRow {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly points: number | null;
  readonly mark: BoardMark;
}

type Rows = ReadonlyArray<BoardRow>;

/** The side rail of a game: points to rank by, or progress for a game without points. */
export type Board = Data.TaggedEnum<{
  Scores: { readonly rows: Rows };
  Progress: { readonly rows: Rows };
  Empty: {};
}>;
export const Board = Data.taggedEnum<Board>();

const byPoints = Order.mapInput(Order.flip(Order.Number), (row: BoardRow) => row.points ?? 0);
const byName = Order.mapInput(Order.String, (row: BoardRow) => row.name);
const ranking = Order.combine(byPoints, byName);

export const scoreBoard = (rows: Rows): Board => Board.Scores({ rows: Arr.sort(rows, ranking) });

export const boardRows = (board: Board): Rows =>
  Board.$match(board, {
    Scores: ({ rows }) => rows,
    Progress: ({ rows }) => rows,
    Empty: () => [],
  });
