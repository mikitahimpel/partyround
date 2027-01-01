import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { OpenPictures, type PictureSubject } from "@partyround/server-images-contract";
import type { ImageRecord } from "../image-repository";
import { fakeImageFetcher, imageServices } from "../testing/image-fakes";
import { jpegSample, pngSample } from "../testing/image-samples";
import { OPEN_API_USER_AGENT } from "./open-http";
import { OpenPicturesLive } from "./open-pictures";

const FOX_PAGE = "https://commons.wikimedia.org/wiki/File:Fox.jpg";
const FOX_THUMB = "https://upload.wikimedia.org/thumb/Fox.jpg/1280px-Fox.jpg";
const NC_PAGE = "https://commons.wikimedia.org/wiki/File:Fox_nc.jpg";
const FLICKR_PHOTO = "https://live.staticflickr.com/1/fox.jpg";
const FLICKR_PAGE = "https://www.flickr.com/photos/ann/1";

type Api = (url: URL) => unknown;

const claims = (files: ReadonlyArray<readonly [string, string]>) => ({
  claims: {
    P18: files.map(([value, rank]) => ({ rank, mainsnak: { datavalue: { value } } })),
  },
});

const fileInfo = (license: string, artist: string, page: string, thumb: string) => ({
  query: {
    pages: [
      {
        imageinfo: [
          {
            url: thumb.replace("/thumb", ""),
            thumburl: thumb,
            descriptionurl: page,
            extmetadata: { License: { value: license }, Artist: { value: artist } },
          },
        ],
      },
    ],
  },
});

// Plays Wikipedia, Wikidata, Commons and Openverse for the red fox (Q8332).
const foxApis: Api = (url) => {
  const params = url.searchParams;
  if (url.hostname === "en.wikipedia.org" && params.get("titles") === "Red fox") {
    return { query: { pages: [{ pageprops: { wikibase_item: "Q8332" } }] } };
  }
  if (url.hostname === "www.wikidata.org" && params.get("entity") === "Q8332") {
    return claims([
      ["Fox old.jpg", "deprecated"],
      ["Fox nc.jpg", "normal"],
      ["Fox.jpg", "preferred"],
    ]);
  }
  if (url.hostname === "commons.wikimedia.org" && params.get("titles") === "File:Fox.jpg") {
    return fileInfo("cc-by-sa-4.0", '<a href="/wiki/User:Ann">Ann</a>', FOX_PAGE, FOX_THUMB);
  }
  if (url.hostname === "commons.wikimedia.org" && params.get("titles") === "File:Fox nc.jpg") {
    return fileInfo("cc-by-nc-2.0", "Bo", NC_PAGE, FOX_THUMB);
  }
  if (url.hostname === "api.openverse.org" && params.get("q") === "Red fox") {
    return {
      results: [
        {
          url: FLICKR_PHOTO,
          creator: "ann",
          license: "by",
          license_version: "2.0",
          foreign_landing_url: FLICKR_PAGE,
        },
        {
          url: "https://x.example/nd.jpg",
          creator: "cy",
          license: "by-nd",
          license_version: "4.0",
        },
      ],
    };
  }
  return undefined;
};

// Answers each API call from `api` as JSON, 404 otherwise, and notes every request it sees.
const fakeApis = (api: Api, seen: Array<Request> = []) =>
  Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) => {
      const url = new URL(request.url);
      for (const [name, value] of request.urlParams.params) {
        url.searchParams.set(name, String(value));
      }
      const body = api(url);
      const response =
        body === undefined ? new Response(null, { status: 404 }) : Response.json(body);
      seen.push(new Request(url, { headers: request.headers }));
      return Effect.succeed(HttpClientResponse.fromWeb(request, response));
    }),
  );

type Setup = {
  readonly api?: Api;
  readonly downloads?: ReadonlyMap<string, Uint8Array>;
  readonly records?: Map<string, ImageRecord>;
  readonly seen?: Array<Request>;
};

const openPictures = (setup: Setup = {}) => {
  const fetcher = fakeImageFetcher(setup.downloads);
  return OpenPicturesLive.pipe(
    Layer.provide(
      Layer.mergeAll(
        fakeApis(setup.api ?? foxApis, setup.seen),
        fetcher,
        imageServices({ fetcher, ...(setup.records ? { records: setup.records } : {}) }),
      ),
    ),
  );
};

const fox: PictureSubject = { title: "Red fox" };

describe("OpenPictures.candidates", () => {
  it.effect("lists Commons pictures through Wikidata, then Openverse, accepted licences only", () =>
    Effect.gen(function* () {
      const seen: Array<Request> = [];
      const found = yield* OpenPictures.use((pictures) => pictures.candidates(fox)).pipe(
        Effect.provide(openPictures({ seen })),
      );
      expect(found).toEqual([
        {
          imageUrl: FOX_THUMB,
          credit: { author: "Ann", license: "CC BY-SA 4.0", sourceUrl: FOX_PAGE },
        },
        {
          imageUrl: FLICKR_PHOTO,
          credit: { author: "ann", license: "CC BY 2.0", sourceUrl: FLICKR_PAGE },
        },
      ]);
      const agents = new Set(seen.map((request) => request.headers.get("user-agent")));
      expect([...agents]).toEqual([OPEN_API_USER_AGENT]);
    }),
  );

  it.effect("goes straight to Wikidata with a QID and still answers when a source is down", () =>
    Effect.gen(function* () {
      const onlyWikimedia: Api = (url) =>
        url.hostname === "api.openverse.org" ? undefined : foxApis(url);
      const found = yield* OpenPictures.use((pictures) =>
        pictures.candidates({ wikidataId: "Q8332", title: "Red fox" }),
      ).pipe(Effect.provide(openPictures({ api: onlyWikimedia })));
      expect(found.map((candidate) => candidate.imageUrl)).toEqual([FOX_THUMB]);
    }),
  );

  it.effect("finds nothing for a subject without an item or a title", () =>
    Effect.gen(function* () {
      const found = yield* OpenPictures.use((pictures) => pictures.candidates({})).pipe(
        Effect.provide(openPictures()),
      );
      expect(found).toEqual([]);
    }),
  );
});

describe("OpenPictures.store", () => {
  it.effect("stores the first picture as an open image and returns it with its credit", () =>
    Effect.gen(function* () {
      const records = new Map<string, ImageRecord>();
      const downloads = new Map([[FOX_THUMB, jpegSample()]]);
      const ref = yield* OpenPictures.use((pictures) =>
        pictures.store("owner-1", fox, { alt: "A red fox" }),
      ).pipe(Effect.provide(openPictures({ downloads, records })));
      expect(ref).toMatchObject({
        alt: "A red fox",
        credit: { author: "Ann", license: "CC BY-SA 4.0", sourceUrl: FOX_PAGE },
      });
      const record = records.get(ref?.imageId ?? "");
      expect(record).toMatchObject({
        ownerId: "owner-1",
        source: "open",
        contentType: "image/jpeg",
      });
    }),
  );

  it.effect("skips candidates for the next picture and passes over broken downloads", () =>
    Effect.gen(function* () {
      const downloads = new Map([[FLICKR_PHOTO, pngSample()]]);
      const next = yield* OpenPictures.use((pictures) =>
        pictures.store("owner-1", fox, { skip: 1 }),
      ).pipe(Effect.provide(openPictures({ downloads })));
      expect(next?.credit?.sourceUrl).toBe(FLICKR_PAGE);
      const broken = yield* OpenPictures.use((pictures) => pictures.store("owner-1", fox)).pipe(
        Effect.provide(openPictures({ downloads })),
      );
      expect(broken?.credit?.sourceUrl).toBe(FLICKR_PAGE);
    }),
  );

  it.effect("returns nothing when no candidate downloads", () =>
    Effect.gen(function* () {
      const ref = yield* OpenPictures.use((pictures) => pictures.store("owner-1", fox)).pipe(
        Effect.provide(openPictures()),
      );
      expect(ref).toBeUndefined();
    }),
  );
});
