import { Arbitrary, Effect } from "effect";

const DEFAULT_RUNS = 200;

export const assertProperty = async <A>(
  arbitrary: Arbitrary.Arbitrary<A>,
  property: (value: A) => boolean,
  options: { readonly runs?: number; readonly seed?: number } = {},
) => {
  const result = await Effect.runPromise(
    Arbitrary.checkEffect(arbitrary, property, { runs: options.runs ?? DEFAULT_RUNS, ...options }),
  );
  const failure = Arbitrary.formatCheckFailure(result);
  if (failure !== undefined) throw new Error(failure);
};
