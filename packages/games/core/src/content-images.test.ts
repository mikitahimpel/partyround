import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import { imageIdsIn, resolveImageRequests } from "./content-images";

const FOX = "0b5d6c1e-1d2a-4c3b-8f4e-5a6b7c8d9e0f";
const OWL = "1c6e7d2f-2e3b-4d4c-9a5f-6b7c8d9e0f1a";

const content = {
  questions: [
    {
      id: "q1",
      image: { imageId: FOX, alt: "Fox" },
      options: [{ id: "a", image: { imageId: OWL } }],
    },
    { id: "q2", image: { generate: "A heron" }, options: [{ id: "b", image: { imageId: FOX } }] },
  ],
};

describe("imageIdsIn", () => {
  it("lists every stored picture once, wherever the game puts it", () => {
    expect(imageIdsIn(content)).toEqual([FOX, OWL]);
  });

  it("ignores ids outside an image field and pending requests", () => {
    expect(imageIdsIn({ note: { imageId: FOX }, image: { generate: "x" } })).toEqual([]);
  });
});

describe("resolveImageRequests", () => {
  it("replaces each request with the stored picture and keeps the rest", async () => {
    const prompts: Array<string> = [];
    const resolved = await Effect.runPromise(
      resolveImageRequests(content, (request) => {
        prompts.push(request.generate);
        return Effect.succeed({ imageId: OWL, alt: request.alt ?? request.generate });
      }),
    );
    expect(prompts).toEqual(["A heron"]);
    expect(resolved).toEqual({
      questions: [
        content.questions[0],
        { ...content.questions[1], image: { imageId: OWL, alt: "A heron" } },
      ],
    });
  });

  it("stops at the first picture that cannot be made", async () => {
    const failure = await Effect.runPromise(
      Effect.flip(resolveImageRequests(content, () => Effect.fail("no model"))),
    );
    expect(failure).toBe("no model");
  });
});
