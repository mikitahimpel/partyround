import { Effect } from "effect";
import {
  isImageRef,
  isImageRequest,
  type ImageId,
  type ImageRef,
  type ImageRequest,
} from "@partyround/schema";

// Every game names a picture field `image`, wherever it sits in its pack content, so the server
// can find and resolve pictures without knowing each game's shape.
const IMAGE_KEY = "image";

type Json = unknown;

const isRecord = (value: Json): value is Readonly<Record<string, Json>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const childrenOf = (value: Json): ReadonlyArray<readonly [string, Json]> => {
  if (Array.isArray(value)) return value.map((item, index) => [String(index), item] as const);
  if (isRecord(value)) return Object.entries(value);
  return [];
};

/** The ids of every stored picture a pack's content names, each once. */
export const imageIdsIn = (content: Json): ReadonlyArray<ImageId> => {
  const found = new Set<ImageId>();
  const visit = (value: Json, key: string | undefined) => {
    if (key === IMAGE_KEY && isImageRef(value)) found.add(value.imageId);
    for (const [childKey, child] of childrenOf(value)) visit(child, childKey);
  };
  visit(content, undefined);
  return [...found];
};

type Resolve<E, R> = (request: ImageRequest) => Effect.Effect<ImageRef, E, R>;

const resolveValue = <E, R>(
  value: Json,
  key: string | undefined,
  resolve: Resolve<E, R>,
): Effect.Effect<Json, E, R> => {
  if (key === IMAGE_KEY && isImageRequest(value)) return resolve(value);
  if (Array.isArray(value)) {
    return Effect.forEach(value, (item) => resolveValue(item, undefined, resolve));
  }
  if (!isRecord(value)) return Effect.succeed(value);
  return Effect.forEach(Object.entries(value), ([childKey, child]) =>
    Effect.map(resolveValue(child, childKey, resolve), (resolved) => [childKey, resolved] as const),
  ).pipe(Effect.map(Object.fromEntries));
};

/**
 * Turns every `{ generate }` picture request in authored content into a stored `ImageRef`, one
 * request at a time; the result decodes with the game's own pack content schema.
 */
export const resolveImageRequests = <E, R>(
  content: Json,
  resolve: Resolve<E, R>,
): Effect.Effect<Json, E, R> => resolveValue(content, undefined, resolve);
