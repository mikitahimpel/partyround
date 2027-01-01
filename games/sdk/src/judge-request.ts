import { Schema } from "effect";

/**
 * A typed answer a game could not settle by matching, for the server's AI judge. Games stay pure:
 * a step returns requests as data, as it returns timers, and the room host answers each with the
 * game's own action in the name of `Actor.Service`.
 */
export const JudgeRequest = Schema.Struct({
  /** The attempt it judges; the game refuses a verdict for an id it no longer waits on. */
  id: Schema.String,
  question: Schema.String,
  answer: Schema.String,
  aliases: Schema.Array(Schema.String),
  response: Schema.String,
  locale: Schema.Literals(["en", "ru"]),
});
export type JudgeRequest = typeof JudgeRequest.Type;
