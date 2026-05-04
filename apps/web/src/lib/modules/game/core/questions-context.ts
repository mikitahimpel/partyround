import { getContext, setContext } from "svelte";
import type { createQuestionsCollection } from "./collections";

const QUESTIONS_CTX = Symbol("questions-context");

export type QuestionsContext = {
  readonly collection: ReturnType<typeof createQuestionsCollection>;
};

export const setQuestionsContext = (ctx: QuestionsContext) => setContext(QUESTIONS_CTX, ctx);
export const getQuestionsContext = (): QuestionsContext => getContext(QUESTIONS_CTX);
