import { Data } from "effect";
import type { StoredImage } from "@partyround/protocol-images";

// One picture slot in the editor: idle, sending bytes (0–1 done), or failed with a reason.
// A finished upload returns to Idle; the slot's pack item then holds the new `ImageRef`.
export type UploadState = Data.TaggedEnum<{
  Idle: {};
  Uploading: { readonly progress: number };
  Drawing: {};
  Failed: { readonly reason: UploadFailure };
}>;
export const UploadState = Data.taggedEnum<UploadState>();

export type UploadFailure = Data.TaggedEnum<{
  WrongType: {};
  TooLarge: {};
  Refused: { readonly message: string };
  Offline: {};
}>;
export const UploadFailure = Data.taggedEnum<UploadFailure>();

export type UploadEvent = Data.TaggedEnum<{
  Started: {};
  Progressed: { readonly progress: number };
  DrawStarted: {};
  Stored: { readonly image: StoredImage };
  Failed: { readonly reason: UploadFailure };
  Dismissed: {};
}>;
export const UploadEvent = Data.taggedEnum<UploadEvent>();

export const isBusy = (state: UploadState) =>
  UploadState.$is("Uploading")(state) || UploadState.$is("Drawing")(state);
