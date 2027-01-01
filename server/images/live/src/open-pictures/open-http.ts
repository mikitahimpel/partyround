import { Duration, Effect, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import type { ImageCredit } from "@partyround/schema";
import { needsAuthor } from "./open-licenses";

// Wikimedia and Openverse ask API clients to name themselves and a way to learn more.
export const OPEN_API_USER_AGENT = "PartyRound/1.0 (+https://partyround.day)";
// A lookup that takes longer is not worth holding pack generation for.
const LOOKUP_TIMEOUT = Duration.seconds(8);
const AUTHOR_MAX_LENGTH = 120;
const SOURCE_URL_MAX_LENGTH = 500;

const ENTITIES: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  "#39": "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
};

/** Commons writes authors as HTML links; a credit line wants the plain name. */
export const plainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(amp|quot|apos|#39|lt|gt|nbsp);/g, (_, name: string) => ENTITIES[name] ?? "")
    .replace(/\s+/g, " ")
    .trim();

/** A credit ready to keep, or undefined when it would be incomplete or too long to show. */
export const makeCredit = (
  author: string | undefined,
  license: string,
  sourceUrl: string,
): ImageCredit | undefined => {
  const name = author === undefined ? "" : plainText(author).slice(0, AUTHOR_MAX_LENGTH).trim();
  if (name === "" && needsAuthor(license)) return undefined;
  if (!sourceUrl.startsWith("https://") || sourceUrl.length > SOURCE_URL_MAX_LENGTH) {
    return undefined;
  }
  return { ...(name === "" ? {} : { author: name }), license, sourceUrl };
};

/** GETs a JSON API and decodes its answer; every failure is just "no answer". */
export const getJson = <S extends Schema.Decoder<unknown>>(
  client: HttpClient.HttpClient,
  schema: S,
  url: URL,
) =>
  client
    .execute(
      HttpClientRequest.get(url, {
        headers: { "user-agent": OPEN_API_USER_AGENT, accept: "application/json" },
      }),
    )
    .pipe(
      Effect.flatMap(HttpClientResponse.filterStatusOk),
      Effect.flatMap((response) => response.json),
      Effect.flatMap(Schema.decodeUnknownEffect(schema)),
      Effect.timeout(LOOKUP_TIMEOUT),
    );
