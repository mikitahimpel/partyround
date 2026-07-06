import type { PublicQuizQuestion } from "@partyround/schema";
import type { WsClient } from "$lib/core";
import { createBufferedCollection } from "./create-buffered-collection";

type QuestionsCollectionDeps = {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<ReadonlyArray<PublicQuizQuestion>>;
};

export function createQuestionsCollection({ wsClient, fetchInitial }: QuestionsCollectionDeps) {
  return createBufferedCollection<PublicQuizQuestion>({
    id: "questions",
    entity: "question",
    getKey: (item) => item.id,
    wsClient,
    fetchInitial,
  });
}
