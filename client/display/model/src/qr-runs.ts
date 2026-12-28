export type QrRun = {
  readonly row: number;
  readonly start: number;
  readonly length: number;
};

function rowRuns(cells: ReadonlyArray<boolean>, row: number): ReadonlyArray<QrRun> {
  const runs: Array<QrRun> = [];
  let start = -1;
  cells.forEach((dark, column) => {
    if (dark && start < 0) {
      start = column;
    }
    if (!dark && start >= 0) {
      runs.push({ row, start, length: column - start });
      start = -1;
    }
  });
  if (start >= 0) {
    runs.push({ row, start, length: cells.length - start });
  }
  return runs;
}

/** Merges each row's dark modules into horizontal runs, so a QR code needs few native views. */
export function qrRuns(matrix: ReadonlyArray<ReadonlyArray<boolean>>): ReadonlyArray<QrRun> {
  return matrix.flatMap((cells, row) => rowRuns(cells, row));
}
