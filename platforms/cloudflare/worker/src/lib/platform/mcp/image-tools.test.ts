import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Base64 } from "effect/encoding";
import type { McpTest } from "effect/ai";
import { fakeImageFetcher, imageServices } from "../../../test-support/image-fakes";
import { pngSample } from "../../../test-support/image-samples";
import { mcpClientFor, mcpLibrary, principal } from "../../../test-support/mcp-harness";
import { otherUser, owner } from "../../../test-support/fixtures";

const FOX_URL = "https://pictures.example/fox.png";
const IMAGE_ID = /^[0-9a-f-]{36}$/;

type Client = Effect.Success<ReturnType<typeof McpTest.makeClient>>;
interface Outcome {
  readonly isError: boolean;
  readonly data: any;
  readonly text: string;
}
type Call = (name: string, args: Record<string, unknown>) => Effect.Effect<Outcome, unknown>;

const callerOf =
  (client: Client): Call =>
  (name, args) =>
    client.callTool({ name, arguments: args }).pipe(
      Effect.map((result) => ({
        isError: result.isError === true,
        data: result.structuredContent,
        text: JSON.stringify(result.content),
      })),
    );

const asUsers = <A, E>(run: (owner: Call, other: Call) => Effect.Effect<A, E>) =>
  Effect.gen(function* () {
    const fetcher = fakeImageFetcher(new Map([[FOX_URL, pngSample("fox")]]));
    const library = mcpLibrary([], [], imageServices({ fetcher }));
    const ownerClient = yield* mcpClientFor(principal(owner.id), library);
    const otherClient = yield* mcpClientFor(principal(otherUser.id), library);
    return yield* run(callerOf(ownerClient), callerOf(otherClient));
  }).pipe(Effect.scoped);

const portraitPack = (images: ReadonlyArray<unknown>) => ({
  pack: {
    gameId: "who-am-i",
    title: "Painters",
    language: "en",
    content: {
      roles: [
        { name: "Frida Kahlo", image: images[0] },
        { name: "Claude Monet", image: images[1] },
      ],
    },
  },
});

describe("upload_image", () => {
  it.effect("stores base64 bytes and answers an id and a link", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const base64 = Base64.encode(pngSample("mine"));
        const uploaded = yield* asOwner("upload_image", { base64, alt: "A fox" });
        expect(uploaded.isError).toBe(false);
        expect(uploaded.data).toMatchObject({ contentType: "image/png", alt: "A fox" });
        expect(uploaded.data.imageId).toMatch(IMAGE_ID);
        expect(uploaded.data.link).toContain(`/images/${uploaded.data.imageId}`);
      }),
    ),
  );

  it.effect("fetches a public URL through the safe fetcher", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const uploaded = yield* asOwner("upload_image", { url: FOX_URL });
        expect(uploaded.data.imageId).toMatch(IMAGE_ID);
        const unreachable = yield* asOwner("upload_image", { url: "https://nowhere.example/x" });
        expect(unreachable.isError).toBe(true);
        expect(unreachable.text).toContain("Could not fetch the picture");
      }),
    ),
  );

  it.effect("refuses bytes that are not a picture, and asks for exactly one source", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const svg = Base64.encode("<svg>".padEnd(64, " "));
        const refused = yield* asOwner("upload_image", { base64: svg });
        expect(refused.isError).toBe(true);
        expect(refused.text).toContain("PNG, JPEG, WebP or GIF");
        const both = yield* asOwner("upload_image", { base64: svg, url: FOX_URL });
        expect(both.text).toContain("exactly one of base64 or url");
        expect((yield* asOwner("upload_image", {})).isError).toBe(true);
      }),
    ),
  );
});

describe("pictures in create_pack", () => {
  it.effect("draws { generate } pictures and keeps uploaded ones", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const { data: uploaded } = yield* asOwner("upload_image", { url: FOX_URL });
        const created = yield* asOwner(
          "create_pack",
          portraitPack([
            { imageId: uploaded.imageId, alt: "Self-portrait" },
            { generate: "An impressionist painter at his easel" },
          ]),
        );
        expect(created.isError).toBe(false);
        const [frida, monet] = created.data.pack.content.roles;
        expect(frida.image).toEqual({ imageId: uploaded.imageId, alt: "Self-portrait" });
        expect(monet.image.imageId).toMatch(IMAGE_ID);
        expect(monet.image.alt).toBe("An impressionist painter at his easel");
      }),
    ),
  );

  it.effect("refuses another user's picture id", () =>
    asUsers((asOwner, asOther) =>
      Effect.gen(function* () {
        const { data: theirs } = yield* asOther("upload_image", { url: FOX_URL });
        const created = yield* asOwner(
          "create_pack",
          portraitPack([{ imageId: theirs.imageId }, undefined]),
        );
        expect(created.isError).toBe(true);
        expect(created.text).toContain("upload it first");
      }),
    ),
  );

  it.effect("refuses an outside URL in place of a picture", () =>
    asUsers((asOwner) =>
      Effect.gen(function* () {
        const created = yield* asOwner("create_pack", portraitPack([{ url: FOX_URL }, undefined]));
        expect(created.isError).toBe(true);
      }),
    ),
  );
});
