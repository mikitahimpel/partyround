export const isArraysEqual = (a: readonly unknown[], b: readonly unknown[]) =>
  a.every((value, index) => value === b[index]);
