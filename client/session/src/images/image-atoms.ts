import { Effect, Option } from "effect";
import { Atom } from "effect/reactivity";
import { imagePath, type StoredImage } from "@partyround/protocol-images";
import type { ImageRef } from "@partyround/schema";
import { ApiClient } from "../atoms/api-client";
import { credentialsAtom, sessionConfigAtom } from "../atoms/session-config";
import type { SessionConfigShape } from "../socket/session-config";
import { precheckImage, sendImage, type ImageFile } from "./image-upload";
import { transitionUpload } from "./image-upload-machine";
import { UploadEvent, UploadFailure, UploadState } from "./image-upload-state";

/** Where a picture's bytes are served, for an `<img src>`. */
export const imageSrc = (config: SessionConfigShape, imageId: string) =>
  `${config.apiUrl}${imagePath(imageId)}`;

export const imageSrcAtom = Atom.family((imageId: string) =>
  Atom.make((get) => imageSrc(get(sessionConfigAtom), imageId)),
);

// Each editor slot (a question, an option, a role) keeps its own upload state by key.
export const uploadStateAtom = Atom.family((_slot: string) =>
  Atom.make<UploadState>(UploadState.Idle()),
);

// Per slot, because an atom function interrupts its previous run: two slots draw at once.
export const generateImageAtom = Atom.family((_slot: string) =>
  ApiClient.mutation("images", "generate"),
);

export interface UploadInput {
  readonly file: Blob & ImageFile;
  readonly alt: string | undefined;
}

export const toImageRef = (image: StoredImage): ImageRef =>
  image.alt === undefined ? { imageId: image.id } : { imageId: image.id, alt: image.alt };

/** Uploads one file for a slot, stepping the slot's state machine; answers the stored picture. */
export const uploadImageAtom = Atom.family((slot: string) =>
  Atom.fn((input: UploadInput, get) => uploadInto(slot, input, get)),
);

const uploadInto = (slot: string, input: UploadInput, get: Atom.FnContext) => {
  const state = uploadStateAtom(slot);
  const step = (event: UploadEvent) => get.set(state, transitionUpload(get(state), event));
  const fail = (reason: UploadFailure) => {
    step(UploadEvent.Failed({ reason }));
    return Effect.fail(reason);
  };
  const refused = precheckImage(input.file);
  if (Option.isSome(refused)) return fail(refused.value);
  step(UploadEvent.Started());
  return sendImage({
    config: get(sessionConfigAtom),
    credentials: get(credentialsAtom),
    file: input.file,
    alt: input.alt,
    onProgress: (progress) => step(UploadEvent.Progressed({ progress })),
  }).pipe(
    Effect.tap((image) => Effect.sync(() => step(UploadEvent.Stored({ image })))),
    Effect.catch(fail),
  );
};

/** Steps a slot's state from the editor: drawing, drawn, failed to draw, dismissed. */
export const stepUploadAtom = Atom.writable(
  () => undefined,
  (ctx, input: { readonly slot: string; readonly event: UploadEvent }) => {
    const state = uploadStateAtom(input.slot);
    ctx.set(state, transitionUpload(ctx.get(state), input.event));
  },
);
