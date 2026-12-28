import { Schema } from "effect";

export const boundedText = (minimum: number, maximum: number) =>
  Schema.String.check(Schema.isBetweenLength(minimum, maximum), Schema.isPattern(/\S/));

export const boundedInt = (minimum: number, maximum: number) =>
  Schema.Int.check(Schema.isBetween({ minimum, maximum }));

export const Locale = Schema.Literals(["en", "ru"]);
export type Locale = typeof Locale.Type;
