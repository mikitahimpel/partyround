import { Effect, Option, Schema } from "effect";
import {
  IMAGE_CONTENT_TYPES,
  MAX_IMAGE_BYTES,
  StoredImage,
  type ImageContentType,
} from "@partyround/protocol-images";
import type { SessionConfigShape } from "../socket/session-config";
import type { Credentials } from "../atoms/session-config";
import { UploadFailure } from "./image-upload-state";

const ACCEPTED: ReadonlySet<string> = new Set(IMAGE_CONTENT_TYPES);
const ProblemMessage = Schema.Struct({ message: Schema.String });
const decodeImage = Schema.decodeUnknownOption(Schema.fromJsonString(StoredImage));
const decodeProblem = Schema.decodeUnknownOption(Schema.fromJsonString(ProblemMessage));

export interface ImageFile {
  readonly type: string;
  readonly size: number;
}

/** Refuses a file the server would refuse, before any byte is sent. */
export const precheckImage = (file: ImageFile): Option.Option<UploadFailure> => {
  if (!ACCEPTED.has(file.type)) return Option.some(UploadFailure.WrongType());
  if (file.size > MAX_IMAGE_BYTES) return Option.some(UploadFailure.TooLarge());
  return Option.none();
};

export const uploadUrl = (config: SessionConfigShape, alt: string | undefined) => {
  const query = alt === undefined || alt.trim() === "" ? "" : `?alt=${encodeURIComponent(alt)}`;
  return `${config.apiUrl}/images${query}`;
};

const refusal = (body: string): UploadFailure =>
  Option.match(decodeProblem(body), {
    onNone: () => UploadFailure.Refused({ message: "" }),
    onSome: ({ message }) => UploadFailure.Refused({ message }),
  });

export interface UploadRequest {
  readonly config: SessionConfigShape;
  readonly credentials: Option.Option<Credentials>;
  readonly file: Blob & ImageFile;
  readonly alt: string | undefined;
  readonly onProgress: (progress: number) => void;
}

// `fetch` cannot report upload progress, so the bytes go through XMLHttpRequest; the answer is
// still decoded with the protocol's `StoredImage`.
export const sendImage = (request: UploadRequest): Effect.Effect<StoredImage, UploadFailure> =>
  Effect.callback<StoredImage, UploadFailure>((resume) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadUrl(request.config, request.alt));
    xhr.withCredentials = true;
    xhr.setRequestHeader("content-type", request.file.type as ImageContentType);
    const token = Option.flatMapNullishOr(request.credentials, (current) => current.token);
    if (Option.isSome(token)) xhr.setRequestHeader("authorization", `Bearer ${token.value}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) request.onProgress(event.loaded / event.total);
    };
    xhr.onerror = () => resume(Effect.fail(UploadFailure.Offline()));
    xhr.onload = () => {
      const image = xhr.status === 200 ? decodeImage(xhr.responseText) : Option.none();
      resume(
        Option.match(image, {
          onNone: () => Effect.fail(refusal(xhr.responseText)),
          onSome: Effect.succeed,
        }),
      );
    };
    xhr.send(request.file);
    return Effect.sync(() => xhr.abort());
  });
