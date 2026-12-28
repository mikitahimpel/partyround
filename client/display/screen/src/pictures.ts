import { imageSrc, type SessionConfigShape } from "@partyround/client-session";
import { pictureResolver, type PictureResolver } from "@partyround/display-model";

/** A display's pictures: the demo's from its bundle, a pack's from the API it talks to. */
export const picturesFor = (config: SessionConfigShape): PictureResolver =>
  pictureResolver((imageId) => imageSrc(config, imageId));
