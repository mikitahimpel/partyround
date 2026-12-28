import { Schema } from "effect";
import { ImageRef } from "./image";

export const Role = Schema.Struct({
  createdBy: Schema.String,
  createdTo: Schema.String,
  name: Schema.NullOr(Schema.String),
  // The portrait follows the name: whoever cannot see the name does not get the picture either.
  image: Schema.optional(ImageRef),
  position: Schema.Number,
  round: Schema.Number,
  isGuessed: Schema.Boolean,
});
export type Role = typeof Role.Type;

export const SettledRole = Schema.Struct({
  createdBy: Schema.String,
  createdTo: Schema.String,
  name: Schema.String,
  position: Schema.Number,
  round: Schema.Number,
  isGuessed: Schema.Boolean,
});
export type SettledRole = typeof SettledRole.Type;

export const Round = Schema.Struct({
  roles: Schema.Array(Role),
});
export type Round = typeof Round.Type;
