import { Effect, Schema } from "effect";
import type { HttpClient } from "effect/http";
import type { OpenPictureCandidate, PictureSubject } from "@partyround/server-images-contract";
import { getJson, makeCredit } from "./open-http";
import { openverseLicense } from "./open-licenses";

// The trailing slash matters: without it the API answers with a redirect.
const OPENVERSE_SEARCH = "https://api.openverse.org/v1/images/";
const ACCEPTED_LICENSES = "cc0,pdm,by,by-sa";
const PAGE_SIZE = 5;
const QUERY_MAX_LENGTH = 100;

const Results = Schema.Struct({
  results: Schema.Array(
    Schema.Struct({
      url: Schema.String,
      creator: Schema.optional(Schema.NullOr(Schema.String)),
      license: Schema.String,
      license_version: Schema.optional(Schema.NullOr(Schema.String)),
      foreign_landing_url: Schema.optional(Schema.NullOr(Schema.String)),
    }),
  ),
});

type Result = (typeof Results.Type)["results"][number];

const searchUrl = (words: string) => {
  const url = new URL(OPENVERSE_SEARCH);
  url.searchParams.set("q", words.slice(0, QUERY_MAX_LENGTH));
  url.searchParams.set("license", ACCEPTED_LICENSES);
  url.searchParams.set("mature", "false");
  url.searchParams.set("page_size", String(PAGE_SIZE));
  return url;
};

const toCandidate = (result: Result): OpenPictureCandidate | undefined => {
  const license = openverseLicense(result.license, result.license_version ?? undefined);
  if (license === undefined) return undefined;
  const credit = makeCredit(result.creator ?? undefined, license, result.foreign_landing_url ?? "");
  if (credit === undefined) return undefined;
  return { imageUrl: result.url, credit };
};

/** Openverse search by the subject's title, accepted licences only; nothing without a title. */
export const openverseCandidates = Effect.fn("OpenPictures.openverse")(function* (
  client: HttpClient.HttpClient,
  subject: PictureSubject,
) {
  const words = subject.title?.trim() ?? "";
  if (words === "") return [];
  const answer = yield* getJson(client, Results, searchUrl(words));
  return answer.results.map(toCandidate).filter((candidate) => candidate !== undefined);
});
