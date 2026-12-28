import { Schema } from "effect";
import { AdmissionCode } from "@partyround/game-core";

export class AdmissionDenied extends Schema.TaggedError<AdmissionDenied>()("AdmissionDenied", {
  code: AdmissionCode,
  message: Schema.String,
}) {}

export class RoomStoreError extends Schema.TaggedError<RoomStoreError>()("RoomStoreError", {
  message: Schema.String,
}) {}

export class RoomNotOpened extends Schema.TaggedError<RoomNotOpened>()("RoomNotOpened", {}) {}

export class PackRefused extends Schema.TaggedError<PackRefused>()("PackRefused", {
  message: Schema.String,
}) {}
