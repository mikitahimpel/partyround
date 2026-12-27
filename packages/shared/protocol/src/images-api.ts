import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";
import { ApiErrors } from "./errors";
import {
  GenerateImagePayload,
  IMAGE_CONTENT_TYPES,
  ImageParams,
  MAX_IMAGE_BYTES,
  StoredImage,
  UploadImageQuery,
} from "./images";
import { Authentication } from "./session";
import { strictPayload, STRICT_PARSE_OPTIONS } from "./strict-payload";

// The server reads the type from the bytes; the header only has to name one of the four.
const UploadBody = HttpApiSchema.StreamUint8Array({
  contentType: IMAGE_CONTENT_TYPES,
  maxBytes: MAX_IMAGE_BYTES,
});

const ImageBytes = Schema.Uint8Array.pipe(HttpApiSchema.asUint8Array());

// Reading an image needs no session: ids are unguessable and reach players only through the
// packs and game state that name them. Writing and deleting are the owner's.
export const ImagesApi = HttpApiGroup.make("images").add(
  HttpApiEndpoint.post("upload", "/images", {
    query: UploadImageQuery,
    payload: UploadBody,
    success: StoredImage,
    error: ApiErrors,
  })
    .middleware(Authentication)
    .annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.post("generate", "/images/generate", {
    payload: GenerateImagePayload,
    success: StoredImage,
    error: ApiErrors,
  })
    .middleware(Authentication)
    .annotate(strictPayload, STRICT_PARSE_OPTIONS),
  HttpApiEndpoint.get("get", "/images/:id", {
    params: ImageParams,
    success: ImageBytes,
    error: ApiErrors,
  }),
  HttpApiEndpoint.delete("remove", "/images/:id", {
    params: ImageParams,
    success: HttpApiSchema.NoContent,
    error: ApiErrors,
  })
    .middleware(Authentication)
    .annotate(strictPayload, STRICT_PARSE_OPTIONS),
);
