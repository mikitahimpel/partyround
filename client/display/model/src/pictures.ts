import { Data } from "effect";

/**
 * The demo's sample pictures, shipped with every big screen so the demo needs no server. Each
 * has a fixed id in the shape of a real one; a real upload never draws these by chance.
 */
export const demoPictureIds = {
  athens: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a01",
  jupiter: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a02",
  saturn: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a03",
  neptune: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a04",
  mars: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a05",
  frida: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a06",
  bat: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a07",
  curie: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a08",
  kettle: "5b0c1f8e-2d4a-4c6e-9a1b-3f7d8e2c4a09",
} as const;

export type DemoPictureName = keyof typeof demoPictureIds;

const demoNames = new Map<string, DemoPictureName>(
  Object.entries(demoPictureIds).map(([name, id]) => [id, name as DemoPictureName]),
);

/** Where a screen gets a picture's bytes: its own bundle for the demo, the API otherwise. */
export type PictureSource = Data.TaggedEnum<{
  Bundled: { readonly name: DemoPictureName };
  Remote: { readonly url: string };
}>;
export const PictureSource = Data.taggedEnum<PictureSource>();

export type PictureResolver = (imageId: string) => PictureSource;

/** Resolves demo ids to the bundled pictures and every other id with `remoteUrlOf`. */
export const pictureResolver =
  (remoteUrlOf: (imageId: string) => string): PictureResolver =>
  (imageId) => {
    const name = demoNames.get(imageId);
    return name === undefined
      ? PictureSource.Remote({ url: remoteUrlOf(imageId) })
      : PictureSource.Bundled({ name });
  };
