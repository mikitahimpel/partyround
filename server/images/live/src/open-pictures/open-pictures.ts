import { Effect, Layer } from "effect";
import { HttpClient } from "effect/http";
import type { ImageRef } from "@partyround/schema";
import {
  ImageStore,
  OpenPictures,
  type OpenPictureCandidate,
  type PictureSubject,
  type StoreOpenPictureOptions,
} from "@partyround/server-images-contract";
import { ImageFetcher } from "../image-fetcher";
import { openverseCandidates } from "./openverse";
import { wikimediaCandidates } from "./wikimedia";

// Each try is a download; after this many broken ones the question simply goes without.
const MAX_DOWNLOADS = 3;

// A source that is down or answers oddly adds no candidates instead of failing the pack.
const orNothing = (source: string) =>
  Effect.catchCause(() =>
    Effect.logWarning(`Open pictures: ${source} gave no answer`).pipe(
      Effect.as<ReadonlyArray<OpenPictureCandidate>>([]),
    ),
  );

const sameFile = (a: OpenPictureCandidate, b: OpenPictureCandidate) => a.imageUrl === b.imageUrl;

const withoutRepeats = (candidates: ReadonlyArray<OpenPictureCandidate>) =>
  candidates.filter(
    (candidate, index) => candidates.findIndex((c) => sameFile(c, candidate)) === index,
  );

const makeOpenPictures = Effect.gen(function* () {
  const client = yield* HttpClient.HttpClient;
  const fetcher = yield* ImageFetcher;
  const images = yield* ImageStore;

  const candidates = Effect.fn("OpenPictures.candidates")(function* (subject: PictureSubject) {
    const wikimedia = yield* wikimediaCandidates(client, subject).pipe(orNothing("Wikimedia"));
    const openverse = yield* openverseCandidates(client, subject).pipe(orNothing("Openverse"));
    return withoutRepeats([...wikimedia, ...openverse]);
  });

  // Undefined when the file cannot be downloaded or is not a picture we keep.
  const tryStore = (ownerId: string, candidate: OpenPictureCandidate, alt: string | undefined) =>
    Effect.gen(function* () {
      const fetched = yield* fetcher.fetch(candidate.imageUrl);
      const image = { bytes: fetched.bytes, source: "open" as const, alt };
      const stored = yield* images.put(ownerId, { ...image, declaredType: fetched.contentType });
      const ref: ImageRef = {
        imageId: stored.id,
        ...(stored.alt === undefined ? {} : { alt: stored.alt }),
        credit: candidate.credit,
      };
      return ref;
    }).pipe(
      Effect.catchTags({
        ImageFetchError: () => Effect.succeed(undefined),
        ImageRejectedError: () => Effect.succeed(undefined),
      }),
    );

  const store = Effect.fn("OpenPictures.store")(function* (
    ownerId: string,
    subject: PictureSubject,
    options: StoreOpenPictureOptions = {},
  ) {
    const found = yield* candidates(subject);
    const tries = found.slice(options.skip ?? 0).slice(0, MAX_DOWNLOADS);
    for (const candidate of tries) {
      const ref = yield* tryStore(ownerId, candidate, options.alt);
      if (ref !== undefined) return ref;
    }
    return undefined;
  });

  return OpenPictures.of({ candidates, store });
});

/** Needs the HttpClient, ImageFetcher and ImageStore the Worker already provides. */
export const OpenPicturesLive = Layer.effect(OpenPictures, makeOpenPictures);
