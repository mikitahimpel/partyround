import type { QuizTeam } from "@party-games/schema";
import type { WsClient } from "$lib/core";
import { createBufferedCollection } from "./create-buffered-collection";

type TeamsCollectionDeps = {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<ReadonlyArray<QuizTeam>>;
};

export function createTeamsCollection({ wsClient, fetchInitial }: TeamsCollectionDeps) {
  return createBufferedCollection<QuizTeam>({
    id: "teams",
    entity: "team",
    getKey: (item) => item.id,
    wsClient,
    fetchInitial,
  });
}
