import { Option } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";
import { credentialsAtom } from "./session-config";

/**
 * How long an answer outlives the last page that read it, so going back to that page shows it
 * at once instead of a loading state. Long enough for an evening of moving between pages.
 */
export const QUERY_TIME_TO_LIVE = "15 minutes";

/**
 * A kept answer older than this is shown at once and fetched again behind it. Zero: every visit
 * refreshes, so a page never stays on data older than its previous visit.
 */
export const QUERY_STALE_TIME = 0;

/** Options for `ApiClient.query`: keep the answer across visits and revalidate it on mount. */
export const keptQuery = { timeToLive: QUERY_TIME_TO_LIVE, staleTime: QUERY_STALE_TIME } as const;

interface Viewer {
  readonly userId: string | null;
  /** When this account became the signed-in one; anything fetched earlier belongs to another. */
  readonly since: number;
}

const NO_EARLIER_VIEWER = 0;

// A renewed guest token keeps the same account, so only a change of user id starts a new viewer.
const viewerAtom = Atom.make((get): Viewer => {
  const userId = Option.getOrNull(get(credentialsAtom))?.userId ?? null;
  const previous = get.self<Viewer>();
  if (Option.isNone(previous)) return { userId, since: NO_EARLIER_VIEWER };
  if (previous.value.userId === userId) return previous.value;
  return { userId, since: Date.now() };
}).pipe(Atom.keepAlive);

const fetchedBefore = <A, E>(success: AsyncResult.Success<A, E>, since: number) =>
  success.timestamp < since;

/**
 * Hides what an earlier account fetched. A kept query refetches when the credentials change, but
 * an Effect atom keeps its previous answer while it runs again, which would show one account's
 * rooms to the next one on a shared device.
 */
const ownedResult = <A, E>(
  result: AsyncResult.AsyncResult<A, E>,
  since: number,
): AsyncResult.AsyncResult<A, E> => {
  if (AsyncResult.isSuccess(result) && fetchedBefore(result, since)) {
    return AsyncResult.initial(true);
  }
  if (AsyncResult.isFailure(result) && Option.isSome(result.previousSuccess)) {
    if (!fetchedBefore(result.previousSuccess.value, since)) return result;
    return AsyncResult.failure(result.cause, { waiting: result.waiting });
  }
  return result;
};

/** A kept query as the signed-in account may see it; `refresh` still reaches the query. */
export const forViewer = <A, E>(
  query: Atom.Atom<AsyncResult.AsyncResult<A, E>>,
): Atom.Atom<AsyncResult.AsyncResult<A, E>> =>
  Atom.transform(query, (get) => {
    const { since } = get(viewerAtom);
    return ownedResult(get(query), since);
  });

/**
 * `Atom.family` holds its atoms through WeakRefs, and the registry finds a kept answer by the
 * atom object. Once no page reads an id, the collector could drop its atom and the next visit
 * would build a new one with nothing in it, so a kept query's family holds its atoms for the
 * session. The registry still disposes each answer after `QUERY_TIME_TO_LIVE`.
 */
export const keptFamily = <Key, A extends object>(make: (key: Key) => A): ((key: Key) => A) => {
  const atoms = new Map<Key, A>();
  return (key) => {
    const existing = atoms.get(key);
    if (existing !== undefined) return existing;
    const atom = make(key);
    atoms.set(key, atom);
    return atom;
  };
};
