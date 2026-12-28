import { Data } from "effect";
import { demoPictureIds, type DemoPictureName } from "@partyround/game-sdk/screen";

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
