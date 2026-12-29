import { Schema } from "effect";
import { SetLocale } from "./question-set";

export const BoardConfig = Schema.Struct({ locale: Schema.optional(SetLocale) });
export type BoardConfig = typeof BoardConfig.Type;
