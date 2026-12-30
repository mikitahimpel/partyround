import { Schema } from "effect";
import { SetLocale } from "./question-set";

/**
 * The room's settings as the board reads them. `language` is the room's own (the host's when the
 * room was made); `locale` names the built-in set outright and wins when both are given.
 */
export const BoardConfig = Schema.Struct({
  locale: Schema.optional(SetLocale),
  language: Schema.optional(SetLocale),
});
export type BoardConfig = typeof BoardConfig.Type;
