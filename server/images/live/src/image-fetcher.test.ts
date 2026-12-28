import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Result } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { MAX_IMAGE_BYTES } from "@partyround/protocol";
import { pngSample } from "../../../test-support/image-samples";
import { checkPublicUrl, ImageFetcher } from "./image-fetcher";

const problem = (url: string) => {
  const result = checkPublicUrl(url);
  return Result.isSuccess(result) ? "accepted" : result.failure;
};

describe("checkPublicUrl", () => {
  it("accepts a public https picture URL", () => {
    expect(problem("https://upload.wikimedia.org/a/b/fox.png")).toBe("accepted");
    expect(problem("https://cdn.example.com:443/fox.png")).toBe("accepted");
  });

  it("refuses other schemes, ports and logins", () => {
    expect(problem("http://example.com/fox.png")).toBe("Only https URLs can be fetched");
    expect(problem("file:///etc/passwd")).toBe("Only https URLs can be fetched");
    expect(problem("https://example.com:8443/fox.png")).toBe("Only the https port is allowed");
    expect(problem("https://user:pw@example.com/fox.png")).toBe("URLs with logins are refused");
    expect(problem("not a url")).toBe("That is not a URL");
  });

  it("refuses loopback, private and numeric addresses in every spelling", () => {
    for (const url of [
      "https://127.0.0.1/x.png",
      "https://10.0.0.8/x.png",
      "https://169.254.169.254/latest/meta-data",
      "https://2130706433/x.png",
      "https://0x7f.1/x.png",
      "https://[::1]/x.png",
      "https://[fd00::1]/x.png",
    ]) {
      expect(problem(url)).toBe("Use a host name, not an IP address");
    }
  });

  it("refuses names that only resolve inside a network", () => {
    for (const host of ["localhost", "api.localhost", "printer.local", "db.internal", "intranet"]) {
      expect(problem(`https://${host}/x.png`)).toBe("That host is not on the public internet");
    }
  });
});

type Page = {
  readonly status: number;
  readonly headers?: Record<string, string>;
  readonly body?: Uint8Array;
};

// Answers each URL from the table, as a host would; unknown URLs answer 404.
const fakeHost = (pages: Record<string, Page>) =>
  Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) => {
      const page = pages[request.url] ?? { status: 404 };
      const body = page.body === undefined ? null : new Uint8Array(page.body);
      const response = new Response(body, { status: page.status, headers: page.headers });
      return Effect.succeed(HttpClientResponse.fromWeb(request, response));
    }),
  );

const fetchWith = (pages: Record<string, Page>, url: string) =>
  ImageFetcher.use((fetcher) => fetcher.fetch(url)).pipe(
    Effect.provide(ImageFetcher.layerWith.pipe(Layer.provide(fakeHost(pages)))),
  );

describe("ImageFetcher", () => {
  it.effect("downloads a picture and follows a redirect to another public host", () =>
    Effect.gen(function* () {
      const png = pngSample();
      const fetched = yield* fetchWith(
        {
          "https://short.example/fox": {
            status: 302,
            headers: { location: "https://cdn.example/fox.png" },
          },
          "https://cdn.example/fox.png": {
            status: 200,
            headers: { "content-type": "image/png" },
            body: png,
          },
        },
        "https://short.example/fox",
      );
      expect(fetched.bytes).toEqual(png);
      expect(fetched.contentType).toBe("image/png");
    }),
  );

  it.effect("refuses a redirect into a private address", () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(
        fetchWith(
          {
            "https://evil.example/x": {
              status: 301,
              headers: { location: "https://169.254.169.254/" },
            },
          },
          "https://evil.example/x",
        ),
      );
      expect(error.message).toBe("Use a host name, not an IP address");
    }),
  );

  it.effect("stops after a few redirects and on error answers", () =>
    Effect.gen(function* () {
      const loop = { status: 302, headers: { location: "https://loop.example/x" } };
      const looped = yield* Effect.flip(
        fetchWith({ "https://loop.example/x": loop }, "https://loop.example/x"),
      );
      expect(looped.message).toBe("Too many redirects");
      const missing = yield* Effect.flip(fetchWith({}, "https://gone.example/x.png"));
      expect(missing.message).toBe("The host answered 404");
    }),
  );

  it.effect("refuses a body over 5 MB, announced or not", () =>
    Effect.gen(function* () {
      const huge = new Uint8Array(MAX_IMAGE_BYTES + 1);
      const announced = {
        status: 200,
        headers: { "content-length": String(huge.length) },
        body: huge,
      };
      const silent = { status: 200, body: huge };
      for (const page of [announced, silent]) {
        const error = yield* Effect.flip(
          fetchWith({ "https://big.example/x": page }, "https://big.example/x"),
        );
        expect(error.message).toBe("The picture is larger than 5 MB");
      }
    }),
  );
});
