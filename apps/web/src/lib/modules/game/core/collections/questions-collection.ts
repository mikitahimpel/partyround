import type { QuizQuestion } from "@party-games/schema";
import type { WsClient } from "$lib/core";
import { createBufferedCollection } from "./create-buffered-collection";

type QuestionsCollectionDeps = {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<ReadonlyArray<QuizQuestion>>;
};

export function createQuestionsCollection({ wsClient, fetchInitial }: QuestionsCollectionDeps) {
  return createBufferedCollection<QuizQuestion>({
    id: "questions",
    entity: "question",
    getKey: (item) => item.id,
    wsClient,
    fetchInitial,
  });
}
