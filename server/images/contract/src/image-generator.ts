import { Context, type Effect } from "effect";
import type { ImageGenerationError } from "./image-errors";

export interface GeneratedImage {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

export type ImageGeneratorShape = {
  readonly generate: (prompt: string) => Effect.Effect<GeneratedImage, ImageGenerationError>;
};

/** Draws a picture for a prompt: Gemini when a Google AI key is set, a placeholder otherwise. */
export class ImageGenerator extends Context.Service<ImageGenerator, ImageGeneratorShape>()(
  "ImageGenerator",
) {}
