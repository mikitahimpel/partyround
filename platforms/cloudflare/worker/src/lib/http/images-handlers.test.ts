import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { makeTestApi } from "../../test-support/api-harness";
import { gifSample, pngSample } from "@partyround/server-images/testing";
import { guestUser, otherUser, owner } from "../../test-support/fixtures";

type Stored = { readonly id: string; readonly contentType: string; readonly source: string };

const upload = (bytes: Uint8Array, contentType = "image/png") => ({
  method: "POST",
  path: "/images?alt=A%20fox",
  bytes: new Uint8Array(bytes),
  headers: { "content-type": contentType },
});

describe("images over HTTP", () => {
  it.effect("stores an upload and serves its bytes with long caching to anyone", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const png = pngSample();
      const stored = yield* send({ ...upload(png), userId: owner.id });
      expect(stored.status).toBe(200);
      const image = stored.body as Stored;
      expect(image).toMatchObject({ contentType: "image/png", source: "upload", alt: "A fox" });
      const served = yield* send({ path: `/images/${image.id}` });
      expect(served.status).toBe(200);
      expect(served.headers?.get("content-type")).toBe("image/png");
      expect(served.headers?.get("cache-control")).toContain("immutable");
      expect(served.body).toEqual(png);
    }),
  );

  it.effect("takes the type from the bytes, not the header", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const stored = yield* send({ ...upload(gifSample(), "image/webp"), userId: owner.id });
      expect((stored.body as Stored).contentType).toBe("image/gif");
    }),
  );

  it.effect("needs a registered session to upload and refuses what is not a picture", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      expect((yield* send(upload(pngSample()))).status).toBe(401);
      expect((yield* send({ ...upload(pngSample()), userId: guestUser.id })).status).toBe(403);
      const text = new TextEncoder().encode("<svg>".padEnd(64, " "));
      const refused = yield* send({ ...upload(text), userId: owner.id });
      expect(refused.status).toBe(400);
    }),
  );

  it.effect("draws a picture from a prompt with the prompt as its alt text", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const drawn = yield* send({
        method: "POST",
        path: "/images/generate",
        body: { prompt: "A lighthouse at dusk" },
        userId: owner.id,
      });
      expect(drawn.status).toBe(200);
      expect(drawn.body).toMatchObject({ source: "generated", alt: "A lighthouse at dusk" });
    }),
  );

  it.effect("lets only the owner delete a picture, and a deleted one is gone", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      const { id } = (yield* send({ ...upload(pngSample()), userId: owner.id })).body as Stored;
      const path = `/images/${id}`;
      expect((yield* send({ method: "DELETE", path, userId: otherUser.id })).status).toBe(404);
      expect((yield* send({ method: "DELETE", path, userId: owner.id })).status).toBe(204);
      expect((yield* send({ path })).status).toBe(404);
    }),
  );

  it.effect("answers 400 for an id that is not an image id", () =>
    Effect.gen(function* () {
      const send = makeTestApi();
      expect((yield* send({ path: "/images/..%2Fsecrets" })).status).toBe(400);
    }),
  );
});
