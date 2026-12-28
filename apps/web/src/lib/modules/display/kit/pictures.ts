import { getContext, setContext } from "svelte";
import { PictureSource, type PictureResolver } from "@partyround/display-model";
import { demoPictureUrls } from "./picture-urls";

const PICTURES = Symbol("display pictures");

const urlOf = PictureSource.$match({
  Bundled: ({ name }) => demoPictureUrls[name],
  Remote: ({ url }) => url,
});

/** Tells every stage below where pictures come from: the bundle for the demo, else the API. */
export const setPictures = (resolve: PictureResolver) => setContext(PICTURES, resolve);

/**
 * Turns a picture id into a URL. Without a resolver there is none, and every stage keeps its
 * text layout.
 */
export const usePictureUrls = (): ((imageId: string) => string | undefined) => {
  const resolve = getContext<PictureResolver | undefined>(PICTURES);
  return (imageId) => (resolve === undefined ? undefined : urlOf(resolve(imageId)));
};
