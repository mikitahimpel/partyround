import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { Base64 } from "effect/encoding";
import { ImageAlt, ImageId } from "@partyround/schema";
import { ImageContentType, MAX_IMAGE_BYTES, type StoredImage } from "@partyround/protocol-images";
import { ImageRejectedError, ImageStore } from "@partyround/server-images-contract";
import { asToolOutcome } from "./library-failures";
import { LibraryToolFailure, McpRequestRejected } from "./mcp-errors";
import { McpLinks } from "./mcp-links";
import { McpPrincipal } from "./mcp-principal";
import { McpQuota } from "./mcp-quota";

// Base64 spends four characters on every three bytes.
const MAX_BASE64_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4;
const URL_MAX_LENGTH = 2_048;

const UploadImageParams = Schema.Struct({
  base64: Schema.optional(
    Schema.String.check(Schema.isMaxLength(MAX_BASE64_LENGTH)).annotate({
      description: "The picture's bytes in base64 (PNG, JPEG, WebP or GIF, at most 5 MB)",
    }),
  ),
  url: Schema.optional(
    Schema.String.check(Schema.isMaxLength(URL_MAX_LENGTH)).annotate({
      description: "A public https URL the server downloads the picture from",
    }),
  ),
  alt: Schema.optional(ImageAlt.annotate({ description: "What the picture shows" })),
});
type UploadImageParams = typeof UploadImageParams.Type;

export const UploadedImage = Schema.Struct({
  imageId: ImageId.annotate({ description: "Use as { imageId } in a pack item's image" }),
  alt: Schema.optional(Schema.String),
  contentType: ImageContentType,
  width: Schema.Int,
  height: Schema.Int,
  link: Schema.String.annotate({ description: "Where the picture is served" }),
});
export type UploadedImage = typeof UploadedImage.Type;

export const UploadImage = Tool.make("upload_image", {
  description:
    "Stores a picture in the user's account for use in packs: give exactly one of base64 " +
    "(the file's bytes) or url (a public https address the server fetches). The bytes must be " +
    "PNG, JPEG, WebP or GIF, at most 5 MB. Returns an imageId to put in a pack item as " +
    "{ imageId, alt }. Prefer url for anything over a few KB: base64 has to be copied into " +
    "the call character by character. To have a picture drawn instead, put " +
    "{ generate: prompt } in the pack.",
  parameters: UploadImageParams,
  success: UploadedImage,
  failure: LibraryToolFailure,
  dependencies: [McpPrincipal],
}).annotate(Tool.Title, "Upload a picture");

export const ImageToolkit = Toolkit.make(UploadImage);

const rejected = (message: string) => new McpRequestRejected({ message });

const decodeBase64 = (base64: string) =>
  Effect.fromResult(Base64.decode(base64.replace(/\s/g, ""))).pipe(
    Effect.mapError(() => new ImageRejectedError({ message: "base64 is not valid base64" })),
  );

const ownerId = McpPrincipal.useSync((principal) => principal.userId);

export const ImageToolkitLive = ImageToolkit.toLayer(
  Effect.gen(function* () {
    const images = yield* ImageStore;
    const links = yield* McpLinks;
    const quota = yield* McpQuota;

    const uploaded = (image: StoredImage): UploadedImage => ({
      imageId: image.id,
      ...(image.alt === undefined ? {} : { alt: image.alt }),
      contentType: image.contentType,
      width: image.width,
      height: image.height,
      link: links.image(image.id),
    });

    const store = Effect.fnUntraced(function* (owner: string, params: UploadImageParams) {
      const { base64, url, alt } = params;
      if (base64 !== undefined && url === undefined) {
        const bytes = yield* decodeBase64(base64);
        return yield* images.put(owner, { bytes, source: "upload", alt });
      }
      if (url !== undefined && base64 === undefined) return yield* images.fromUrl(owner, url, alt);
      return yield* rejected("Give exactly one of base64 or url");
    });

    return ImageToolkit.of({
      upload_image: (params) =>
        quota.consume("writes").pipe(
          Effect.andThen(ownerId),
          Effect.flatMap((owner) => store(owner, params)),
          Effect.map(uploaded),
          asToolOutcome,
        ),
    });
  }),
);
