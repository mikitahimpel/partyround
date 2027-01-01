import { Effect, Schema } from "effect";
import type { HttpClient } from "effect/http";
import type { OpenPictureCandidate, PictureSubject } from "@partyround/server-images-contract";
import { getJson, makeCredit } from "./open-http";
import { commonsLicense } from "./open-licenses";

const WIKIDATA_API = "https://www.wikidata.org/w/api.php";
const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
// Wide enough for a TV, small enough to stay far under the 5 MB limit as a JPEG thumbnail.
const THUMB_WIDTH = 1280;
// A few files per subject is plenty of choice for "Replace picture".
const MAX_FILES = 3;
const WIKIDATA_ID = /^Q\d{1,12}$/;
const LANGUAGE = /^[a-z]{2,3}(-[a-z]+)?$/;
const DEFAULT_LANGUAGE = "en";

const Claims = Schema.Struct({
  claims: Schema.Struct({
    P18: Schema.optional(
      Schema.Array(
        Schema.Struct({
          rank: Schema.String,
          mainsnak: Schema.Struct({
            datavalue: Schema.optional(Schema.Struct({ value: Schema.String })),
          }),
        }),
      ),
    ),
  }),
});

const PageProps = Schema.Struct({
  query: Schema.optional(
    Schema.Struct({
      pages: Schema.Array(
        Schema.Struct({
          pageprops: Schema.optional(
            Schema.Struct({ wikibase_item: Schema.optional(Schema.String) }),
          ),
        }),
      ),
    }),
  ),
});

const MetaValue = Schema.optional(Schema.Struct({ value: Schema.String }));

const FileInfo = Schema.Struct({
  query: Schema.optional(
    Schema.Struct({
      pages: Schema.Array(
        Schema.Struct({
          imageinfo: Schema.optional(
            Schema.Array(
              Schema.Struct({
                url: Schema.String,
                thumburl: Schema.optional(Schema.String),
                descriptionurl: Schema.String,
                extmetadata: Schema.optional(
                  Schema.Struct({ License: MetaValue, Artist: MetaValue }),
                ),
              }),
            ),
          ),
        }),
      ),
    }),
  ),
});

const apiUrl = (base: string, params: Record<string, string>) => {
  const url = new URL(base);
  const all = { ...params, format: "json", formatversion: "2", origin: "*" };
  for (const [name, value] of Object.entries(all)) url.searchParams.set(name, value);
  return url;
};

const itemForTitle = (client: HttpClient.HttpClient, title: string, language: string) =>
  getJson(
    client,
    PageProps,
    apiUrl(`https://${language}.wikipedia.org/w/api.php`, {
      action: "query",
      prop: "pageprops",
      ppprop: "wikibase_item",
      redirects: "1",
      titles: title,
    }),
  ).pipe(Effect.map((answer) => answer.query?.pages[0]?.pageprops?.wikibase_item));

// The item's pictures, preferred first, deprecated ones left out.
const filesOfItem = (client: HttpClient.HttpClient, item: string) =>
  getJson(
    client,
    Claims,
    apiUrl(WIKIDATA_API, { action: "wbgetclaims", entity: item, property: "P18" }),
  ).pipe(
    Effect.map((answer) => {
      const claims = (answer.claims.P18 ?? []).filter((claim) => claim.rank !== "deprecated");
      const ranked = [
        ...claims.filter((claim) => claim.rank === "preferred"),
        ...claims.filter((claim) => claim.rank !== "preferred"),
      ];
      return ranked.flatMap((claim) => claim.mainsnak.datavalue?.value ?? []).slice(0, MAX_FILES);
    }),
  );

const candidateForFile = (client: HttpClient.HttpClient, file: string) =>
  getJson(
    client,
    FileInfo,
    apiUrl(COMMONS_API, {
      action: "query",
      titles: `File:${file}`,
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiextmetadatafilter: "License|Artist",
      iiurlwidth: String(THUMB_WIDTH),
    }),
  ).pipe(
    Effect.map((answer): OpenPictureCandidate | undefined => {
      const info = answer.query?.pages[0]?.imageinfo?.[0];
      if (info === undefined) return undefined;
      const license = commonsLicense(info.extmetadata?.License?.value ?? "");
      if (license === undefined) return undefined;
      const credit = makeCredit(info.extmetadata?.Artist?.value, license, info.descriptionurl);
      if (credit === undefined) return undefined;
      return { imageUrl: info.thumburl ?? info.url, credit };
    }),
  );

const itemOf = (client: HttpClient.HttpClient, subject: PictureSubject) => {
  if (subject.wikidataId !== undefined && WIKIDATA_ID.test(subject.wikidataId)) {
    return Effect.succeed<string | undefined>(subject.wikidataId);
  }
  const language = subject.language ?? DEFAULT_LANGUAGE;
  if (subject.title === undefined || !LANGUAGE.test(language)) return Effect.succeed(undefined);
  return itemForTitle(client, subject.title, language);
};

/** The subject's Wikidata pictures (P18) as Commons files with an accepted licence. */
export const wikimediaCandidates = Effect.fn("OpenPictures.wikimedia")(function* (
  client: HttpClient.HttpClient,
  subject: PictureSubject,
) {
  const item = yield* itemOf(client, subject);
  if (item === undefined) return [];
  const files = yield* filesOfItem(client, item);
  const candidates = yield* Effect.forEach(files, (file) => candidateForFile(client, file));
  return candidates.filter((candidate) => candidate !== undefined);
});
