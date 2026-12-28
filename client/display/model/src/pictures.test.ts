import { describe, expect, it } from "vitest";
import { demoPictureIds } from "@partyround/game-sdk/screen";
import { PictureSource, pictureResolver } from "./pictures.ts";

const resolve = pictureResolver((id) => `https://api.example/images/${id}`);

describe("pictureResolver", () => {
  it("draws a demo picture from the bundle", () => {
    expect(resolve(demoPictureIds.saturn)).toEqual(PictureSource.Bundled({ name: "saturn" }));
  });

  it("asks the API for any other picture", () => {
    const id = "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a";
    expect(resolve(id)).toEqual(PictureSource.Remote({ url: `https://api.example/images/${id}` }));
  });

  it("gives every demo picture a distinct id", () => {
    const ids = Object.values(demoPictureIds);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
