import { Context, Duration, Effect, Layer, Result, Stream } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { MAX_IMAGE_BYTES } from "@partyround/protocol-images";
import { ImageFetchError } from "@partyround/server-images-contract";

// The whole fetch, redirects included, must finish in this time.
const FETCH_TIMEOUT = Duration.seconds(10);
// A CDN may bounce once or twice; more hops than this is not a picture host.
const MAX_REDIRECTS = 3;
const HTTPS_PORT = "443";
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
// Picture hosts such as Wikimedia refuse requests that do not say who is asking.
const USER_AGENT = "PartyRound/1.0 (+https://partyround.day)";
// Names that only resolve inside a network, never on the public internet.
const PRIVATE_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home.arpa", ".corp"];

export interface FetchedImage {
  readonly bytes: Uint8Array;
  readonly contentType: string | undefined;
}

type ImageFetcherShape = {
  readonly fetch: (url: string) => Effect.Effect<FetchedImage, ImageFetchError>;
};

const refused = (message: string) => new ImageFetchError({ message });

const isIpLiteral = (hostname: string) =>
  hostname.startsWith("[") || /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);

const isPrivateName = (hostname: string) =>
  hostname === "localhost" ||
  !hostname.includes(".") ||
  PRIVATE_SUFFIXES.some((suffix) => hostname.endsWith(suffix));

/**
 * Accepts only a public https URL by host name. The URL parser has already turned numeric hosts
 * such as `2130706433` into dotted addresses, so every IP form is caught as a literal; a Worker's
 * fetch cannot reach a private network, which covers names that resolve to private addresses.
 */
export const checkPublicUrl = (raw: string): Result.Result<URL, string> => {
  const url = URL.parse(raw);
  if (url === null) return Result.fail("That is not a URL");
  if (url.protocol !== "https:") return Result.fail("Only https URLs can be fetched");
  if (url.username !== "" || url.password !== "")
    return Result.fail("URLs with logins are refused");
  if (url.port !== "" && url.port !== HTTPS_PORT)
    return Result.fail("Only the https port is allowed");
  const hostname = url.hostname.toLowerCase();
  if (isIpLiteral(hostname)) return Result.fail("Use a host name, not an IP address");
  if (isPrivateName(hostname)) return Result.fail("That host is not on the public internet");
  return Result.succeed(url);
};

const checked = (raw: string) =>
  Effect.fromResult(checkPublicUrl(raw)).pipe(Effect.mapError(refused));

interface Download {
  readonly parts: Array<Uint8Array>;
  size: number;
}

const joinParts = (download: Download) => {
  const bytes = new Uint8Array(download.size);
  let offset = 0;
  for (const chunk of download.parts) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
};

// Counts bytes as they arrive, so a host that lies about its size cannot fill the Worker's memory.
const readCapped = (stream: Stream.Stream<Uint8Array, unknown>) =>
  stream.pipe(
    Stream.mapError(() => refused("The download broke off")),
    Stream.runFoldEffect(
      (): Download => ({ parts: [], size: 0 }),
      (download, part) => {
        const size = download.size + part.length;
        if (size > MAX_IMAGE_BYTES) return Effect.fail(refused("The picture is larger than 5 MB"));
        download.parts.push(part);
        download.size = size;
        return Effect.succeed(download);
      },
    ),
    Effect.map(joinParts),
  );

const makeFetcher = Effect.gen(function* () {
  const client = yield* HttpClient.HttpClient;

  const download = (url: URL, hops: number): Effect.Effect<FetchedImage, ImageFetchError> =>
    Effect.gen(function* () {
      const response = yield* client
        .execute(HttpClientRequest.get(url, { headers: { "user-agent": USER_AGENT } }))
        .pipe(Effect.mapError(() => refused(`Could not reach ${url.hostname}`)));
      if (REDIRECT_STATUSES.has(response.status)) {
        if (hops >= MAX_REDIRECTS) return yield* refused("Too many redirects");
        const next = yield* checked(new URL(response.headers["location"] ?? "", url).href);
        return yield* download(next, hops + 1);
      }
      if (response.status !== 200) return yield* refused(`The host answered ${response.status}`);
      const length = Number(response.headers["content-length"] ?? 0);
      if (length > MAX_IMAGE_BYTES) return yield* refused("The picture is larger than 5 MB");
      const bytes = yield* readCapped(response.stream);
      return { bytes, contentType: response.headers["content-type"]?.split(";")[0]?.trim() };
    });

  const fetch = Effect.fn("ImageFetcher.fetch")(function* (raw: string) {
    const url = yield* checked(raw);
    return yield* download(url, 0).pipe(
      Effect.timeoutOrElse({
        duration: FETCH_TIMEOUT,
        orElse: () => Effect.fail(refused("The host took too long")),
      }),
    );
  });

  return ImageFetcher.of({ fetch });
});

/** Downloads a picture from a public https URL for MCP's `upload_image`. */
export class ImageFetcher extends Context.Service<ImageFetcher, ImageFetcherShape>()(
  "ImageFetcher",
) {
  /** Needs an HttpClient that leaves redirects to it: see `manualRedirects`. */
  static readonly layer = Layer.effect(ImageFetcher, makeFetcher);

  // Redirects are followed by hand so every hop's address is checked again.
  static readonly manualRedirects = Layer.succeed(FetchHttpClient.RequestInit, {
    redirect: "manual",
  });
}
