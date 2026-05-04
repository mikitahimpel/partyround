import type { QuizAnswer } from "@party-games/schema";
import type { WsClient } from "$lib/core";
import { createBufferedCollection } from "./create-buffered-collection";

type AnswersCollectionDeps = {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<ReadonlyArray<QuizAnswer>>;
};

export function createAnswersCollection({ wsClient, fetchInitial }: AnswersCollectionDeps) {
  return createBufferedCollection<QuizAnswer>({
    id: "answers",
    entity: "answer",
    getKey: (item) => `${item.questionId}:${item.userId}`,
    wsClient,
    fetchInitial,
  });
}
