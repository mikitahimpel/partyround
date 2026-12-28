import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { ImageInput, ImageRef, isImageRequest } from "./image";

const IMAGE_ID = "0b5d6c1e-1d2a-4c3b-8f4e-5a6b7c8d9e0f";

const accepts = (schema: Schema.Codec<unknown, unknown>, input: unknown) =>
  Result.isSuccess(Schema.decodeUnknownResult(schema)(input));

describe("ImageRef", () => {
  it("accepts a stored image id with optional alt text", () => {
    expect(accepts(ImageRef, { imageId: IMAGE_ID })).toBe(true);
    expect(accepts(ImageRef, { imageId: IMAGE_ID, alt: "A red fox" })).toBe(true);
  });

  it("never takes an outside URL or a made-up id", () => {
    expect(accepts(ImageRef, { imageId: "https://example.com/fox.png" })).toBe(false);
    expect(accepts(ImageRef, { imageId: "fox" })).toBe(false);
    expect(accepts(ImageRef, { url: "https://example.com/fox.png" })).toBe(false);
  });

  it("refuses empty or overlong alt text", () => {
    expect(accepts(ImageRef, { imageId: IMAGE_ID, alt: "  " })).toBe(false);
    expect(accepts(ImageRef, { imageId: IMAGE_ID, alt: "x".repeat(201) })).toBe(false);
  });
});

describe("ImageInput", () => {
  it("takes a stored id or a prompt to draw", () => {
    expect(accepts(ImageInput, { imageId: IMAGE_ID })).toBe(true);
    expect(accepts(ImageInput, { generate: "A lighthouse at dusk" })).toBe(true);
    expect(isImageRequest({ generate: "A lighthouse at dusk" })).toBe(true);
    expect(isImageRequest({ imageId: IMAGE_ID })).toBe(false);
  });

  it("refuses an empty or overlong prompt", () => {
    expect(accepts(ImageInput, { generate: "" })).toBe(false);
    expect(accepts(ImageInput, { generate: "x".repeat(501) })).toBe(false);
  });
});
