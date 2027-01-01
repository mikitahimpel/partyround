import { Schema } from "effect";

const ALT_MAX_LENGTH = 200;
// Long enough for a scene description, short enough to keep an image call cheap.
const PROMPT_MAX_LENGTH = 500;

// Ids are random v4 UUIDs: unguessable, so a picture is reachable only through the game state
// or pack that names it.
export const ImageId = Schema.String.check(Schema.isUUID(4));
export type ImageId = typeof ImageId.Type;

export const ImageAlt = Schema.Trim.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(ALT_MAX_LENGTH),
);

// Room for "Photographer Name (User:Handle)" from Commons without cutting real names.
const CREDIT_AUTHOR_MAX_LENGTH = 120;
// The longest licence label is "CC BY-SA 4.0"; this leaves room for future spellings.
const CREDIT_LICENSE_MAX_LENGTH = 40;
// Commons file pages with long titles stay well under this once percent-encoded.
const CREDIT_URL_MAX_LENGTH = 500;

// Who made a picture from an open collection and under which licence, shown beside it.
export const ImageCredit = Schema.Struct({
  author: Schema.optional(
    Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(CREDIT_AUTHOR_MAX_LENGTH)),
  ),
  license: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(CREDIT_LICENSE_MAX_LENGTH)),
  sourceUrl: Schema.String.check(
    Schema.isPattern(/^https:\/\//),
    Schema.isMaxLength(CREDIT_URL_MAX_LENGTH),
  ),
});
export type ImageCredit = typeof ImageCredit.Type;

// A picture in a pack or in game state: an opaque id served by the API, never an outside URL.
export const ImageRef = Schema.Struct({
  imageId: ImageId.annotate({ description: "An id from upload_image or the editor's upload" }),
  alt: Schema.optional(ImageAlt.annotate({ description: "What the picture shows, for alt text" })),
  credit: Schema.optional(
    ImageCredit.annotate({ description: "Author, licence and page of an open-licence picture" }),
  ),
});
export type ImageRef = typeof ImageRef.Type;

// Asks the server to draw a picture when the pack is saved; it becomes an `ImageRef`.
export const ImageRequest = Schema.Struct({
  generate: Schema.Trim.check(
    Schema.isMinLength(1),
    Schema.isMaxLength(PROMPT_MAX_LENGTH),
  ).annotate({ description: "A prompt for the picture the server generates and stores" }),
  alt: Schema.optional(ImageAlt),
});
export type ImageRequest = typeof ImageRequest.Type;

export const ImageInput = Schema.Union([ImageRef, ImageRequest]).annotate({
  description: "A stored picture as { imageId } or a picture to draw as { generate: prompt }",
});
export type ImageInput = typeof ImageInput.Type;

export const isImageRequest = Schema.is(ImageRequest);
export const isImageRef = Schema.is(ImageRef);
