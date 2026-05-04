import { getContext, setContext } from "svelte";
import type { createAnswersCollection } from "./collections";

const ANSWERS_CTX = Symbol("answers-context");

export type AnswersContext = {
  readonly collection: ReturnType<typeof createAnswersCollection>;
};

export const setAnswersContext = (ctx: AnswersContext) => setContext(ANSWERS_CTX, ctx);
export const getAnswersContext = (): AnswersContext => getContext(ANSWERS_CTX);
