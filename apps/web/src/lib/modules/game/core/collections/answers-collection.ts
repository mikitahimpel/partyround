import type { PublicQuizAnswer } from "@partyround/schema";
import type { WsClient } from "$lib/core";
import { createBufferedCollection } from "./create-buffered-collection";

type AnswersCollectionDeps = {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<ReadonlyArray<PublicQuizAnswer>>;
};

export function createAnswersCollection({ wsClient, fetchInitial }: AnswersCollectionDeps) {
  return createBufferedCollection<PublicQuizAnswer>({
    id: "answers",
    entity: "answer",
    getKey: (item) => `${item.questionId}:${item.userId}`,
    wsClient,
    fetchInitial,
  });
}
