import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import {
  Image,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  StyleSheet,
} from "react-native";

import { PictureSource, stageColors, type PictureResolver } from "@partyround/display-model";
import type { ImageRef } from "@partyround/game-core";
import { demoPictureImages } from "./picture-images.ts";

// Without a resolver a screen cannot reach any picture and every stage keeps its text layout.
const PicturesContext = createContext<PictureResolver | null>(null);

/** Tells every stage below where pictures come from: the bundle for the demo, else the API. */
export function PicturesProvider({
  resolve,
  children,
}: {
  readonly resolve: PictureResolver;
  readonly children: ReactNode;
}) {
  return <PicturesContext.Provider value={resolve}>{children}</PicturesContext.Provider>;
}

const imageSourceOf = PictureSource.$match({
  Bundled: ({ name }): ImageSourcePropType => demoPictureImages[name],
  Remote: ({ url }): ImageSourcePropType => ({ uri: url }),
});

type StagePictureProps = {
  readonly image: ImageRef;
  readonly style?: StyleProp<ImageStyle>;
};

/**
 * A pack's picture, filling its box. A picture that cannot load draws nothing, so the stage
 * falls back to the text it always shows beside it.
 */
export function StagePicture({ image, style }: StagePictureProps) {
  const resolve = useContext(PicturesContext);
  const [failedId, setFailedId] = useState<string | null>(null);
  if (resolve === null || failedId === image.imageId) {
    return null;
  }
  return (
    <Image
      source={imageSourceOf(resolve(image.imageId))}
      style={[styles.picture, style]}
      resizeMode="cover"
      accessibilityLabel={image.alt}
      onError={() => setFailedId(image.imageId)}
    />
  );
}

/** Fetches the pictures a stage is about to show, so they appear with their question. */
export function usePreloadPictures(images: ReadonlyArray<ImageRef>) {
  const resolve = useContext(PicturesContext);
  const key = images.map((image) => image.imageId).join(" ");
  useEffect(() => {
    if (resolve === null) {
      return;
    }
    for (const id of key.split(" ").filter((part) => part !== "")) {
      const source = resolve(id);
      if (source._tag === "Remote") {
        // A failed prefetch only means the picture loads when it shows, or falls back then.
        Image.prefetch(source.url).catch(() => undefined);
      }
    }
  }, [resolve, key]);
}

const styles = StyleSheet.create({
  picture: { backgroundColor: stageColors.cardSunken },
});
