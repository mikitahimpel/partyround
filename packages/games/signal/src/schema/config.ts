import { Schema } from "effect";
import { MAX_CYCLES, MIN_CYCLES } from "../rules";
import { DeckLocale } from "./deck";

export const Cycles = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_CYCLES, maximum: MAX_CYCLES }),
);
export type Cycles = typeof Cycles.Type;

export const SignalConfig = Schema.Struct({
  cycles: Schema.optional(Cycles),
  locale: Schema.optional(DeckLocale),
});
export type SignalConfig = typeof SignalConfig.Type;
