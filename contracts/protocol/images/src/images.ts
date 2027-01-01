import { Schema } from "effect";
import { ImageAlt, ImageId } from "@partyround/schema";

export const IMAGE_CONTENT_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const ImageContentType = Schema.Literals(IMAGE_CONTENT_TYPES);
export type ImageContentType = typeof ImageContentType.Type;

// A phone photo at full quality fits; anything larger slows every screen that shows it.
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
// Long enough for a scene description, short enough to keep an image call cheap.
const PROMPT_MAX_LENGTH = 500;

// "open": found in an open-licence collection (Wikimedia Commons, Openverse) for a question.
export const ImageSource = Schema.Literals(["upload", "generated", "url", "open"]);
export type ImageSource = typeof ImageSource.Type;

export const StoredImage = Schema.Struct({
  id: ImageId,
  contentType: ImageContentType,
  size: Schema.Int,
  width: Schema.Int,
  height: Schema.Int,
  alt: Schema.optional(Schema.String),
  source: ImageSource,
  createdAt: Schema.Number,
});
export type StoredImage = typeof StoredImage.Type;

export const ImageParams = { id: ImageId };

export const UploadImageQuery = Schema.Struct({ alt: Schema.optional(ImageAlt) });

export const ImagePrompt = Schema.Trim.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(PROMPT_MAX_LENGTH),
);

export const GenerateImagePayload = Schema.Struct({
  prompt: ImagePrompt,
  alt: Schema.optional(ImageAlt),
});
export type GenerateImagePayload = typeof GenerateImagePayload.Type;

/** The path the API serves an image's bytes at, relative to the API's base URL. */
export const imagePath = (id: string) => `/images/${encodeURIComponent(id)}`;
