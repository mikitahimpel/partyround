/** A square of a topic grid: its value, whether it was played, and what a screen reader hears. */
export interface TopicGridCell {
  readonly key: string;
  readonly value: number;
  readonly played: boolean;
  readonly label: string;
}

/** A theme over its squares, read top to bottom from the cheapest. */
export interface TopicGridColumn {
  readonly key: string;
  readonly title: string;
  readonly cells: ReadonlyArray<TopicGridCell>;
}
