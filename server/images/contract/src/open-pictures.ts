import { Context, type Effect } from "effect";
import type { ImageCredit, ImageRef } from "@partyround/schema";
import type { DatabaseError } from "@partyround/server-db";
import type { ImageStorageError } from "./image-errors";

/** What a question's picture shows, as the AI names it. */
export interface PictureSubject {
  /** A Wikidata item such as "Q243"; its main picture (P18) is tried first. */
  readonly wikidataId?: string | undefined;
  /** An exact Wikipedia article title; also the search words for Openverse. */
  readonly title?: string | undefined;
  /** The Wikipedia the title belongs to, such as "ru"; "en" when absent. */
  readonly language?: string | undefined;
}

/** A picture with an accepted open licence, not yet downloaded. */
export interface OpenPictureCandidate {
  readonly imageUrl: string;
  readonly credit: ImageCredit;
}

export interface StoreOpenPictureOptions {
  readonly alt?: string | undefined;
  /** How many candidates to pass over: "Replace picture" asks for the next one. */
  readonly skip?: number | undefined;
}

export type OpenPicturesShape = {
  /**
   * Candidates under CC0, CC BY, CC BY-SA or public domain, best first: Wikimedia Commons
   * through Wikidata, then Openverse. A source that fails adds nothing, so the list may be empty.
   */
  readonly candidates: (
    subject: PictureSubject,
  ) => Effect.Effect<ReadonlyArray<OpenPictureCandidate>>;
  /**
   * Downloads and stores the first candidate after `skip` that passes the byte checks and
   * returns it with its credit; undefined when none does, so the question goes without.
   */
  readonly store: (
    ownerId: string,
    subject: PictureSubject,
    options?: StoreOpenPictureOptions,
  ) => Effect.Effect<ImageRef | undefined, ImageStorageError | DatabaseError>;
};

/** Pictures for questions from open collections, stored as the owner's images. */
export class OpenPictures extends Context.Service<OpenPictures, OpenPicturesShape>()(
  "OpenPictures",
) {}
