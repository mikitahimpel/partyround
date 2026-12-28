import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES } from "@partyround/protocol";
import { gifSample, jpegSample, pngSample, webpSample } from "../../../test-support/image-samples";
import { inspectImage, MAX_IMAGE_DIMENSION } from "./image-bytes";
import { PLACEHOLDER_SIZE } from "./image-placeholder";

const verdict = (bytes: Uint8Array, declared?: string) => {
  const result = inspectImage(bytes, declared);
  return Result.isSuccess(result) ? result.success : result.failure;
};

describe("inspectImage", () => {
  it("reads type and size from each accepted format", () => {
    expect(verdict(pngSample())).toEqual({ contentType: "image/png", ...PLACEHOLDER_SIZE });
    expect(verdict(jpegSample(64, 48))).toEqual({
      contentType: "image/jpeg",
      width: 64,
      height: 48,
    });
    expect(verdict(gifSample(32, 16))).toEqual({ contentType: "image/gif", width: 32, height: 16 });
    expect(verdict(webpSample(100, 80))).toEqual({
      contentType: "image/webp",
      width: 100,
      height: 80,
    });
  });

  it("trusts the bytes, not the label the file came with", () => {
    expect(verdict(pngSample(), "image/jpeg")).toBe("The file is image/png, not image/jpeg");
    expect(verdict(pngSample(), "image/png")).toMatchObject({ contentType: "image/png" });
  });

  it("refuses a picture header glued onto something else", () => {
    const png = pngSample();
    expect(verdict(png.subarray(0, png.length - 20))).toBe("PNG is cut or padded");
    expect(verdict(Uint8Array.from([...png, 0x3c, 0x73]))).toBe("PNG is cut or padded");
    const jpeg = jpegSample();
    expect(verdict(jpeg.subarray(0, jpeg.length - 2))).toBe("JPEG is cut short");
    const gif = gifSample();
    expect(verdict(gif.subarray(0, gif.length - 1))).toBe("GIF is cut short");
    const webp = webpSample();
    expect(verdict(Uint8Array.from([...webp, 0]))).toBe("WebP is cut or padded");
  });

  it("refuses other formats, scripts and empty files", () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>');
    expect(verdict(svg)).toBe("Pictures must be PNG, JPEG, WebP or GIF");
    expect(verdict(new Uint8Array())).toBe("The file is too small to be a picture");
  });

  it("caps the file size and the picture's sides", () => {
    expect(verdict(new Uint8Array(MAX_IMAGE_BYTES + 1))).toBe("Pictures can be at most 5 MB");
    expect(verdict(gifSample(MAX_IMAGE_DIMENSION + 1, 10))).toContain("pixels on a side");
    expect(verdict(gifSample(0, 10))).toContain("pixels on a side");
  });
});
