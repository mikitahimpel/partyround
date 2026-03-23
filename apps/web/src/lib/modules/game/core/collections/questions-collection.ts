import { createCollection } from "@tanstack/svelte-db";
import type { WsClient, SyncAction } from "$lib/core";

interface QuizQuestion {
  id: string;
  question: string;
  controlType: "single-select" | "multi-select" | "text-input";
  options: Array<{ id: string; label: string }>;
  difficulty: string;
  points?: number;
}

interface QuestionsCollectionDeps {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<ReadonlyArray<QuizQuestion>>;
}

export function createQuestionsCollection({ wsClient, fetchInitial }: QuestionsCollectionDeps) {
  const buffer: Array<{ action: SyncAction; data: QuizQuestion }> = [];
  let ready = false;

  return createCollection({
    id: "questions",
    getKey: (item: QuizQuestion) => item.id,
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        const unsubscribe = wsClient.onEntity<QuizQuestion>("question", (event) => {
          if (!ready) {
            buffer.push({ action: event.action, data: event.data });
            return;
          }
          begin();
          write({ type: event.action, value: event.data });
          commit();
        });

        fetchInitial()
          .then((questions) => {
            begin();
            for (const q of questions) write({ type: "insert", value: q });
            commit();
            for (const b of buffer) {
              begin();
              write({ type: b.action, value: b.data });
              commit();
            }
            ready = true;
            markReady();
          })
          .catch(() => markReady());

        return unsubscribe;
      },
    },
  });
}
