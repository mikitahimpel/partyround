import type { Player } from "@party-games/schema";
import type { WsClient } from "$lib/core";
import { createBufferedCollection } from "./create-buffered-collection";

type PlayersCollectionDeps = {
  readonly wsClient: WsClient;
  readonly fetchInitial: () => Promise<ReadonlyArray<Player>>;
};

export function createPlayersCollection({ wsClient, fetchInitial }: PlayersCollectionDeps) {
  return createBufferedCollection<Player>({
    id: "players",
    entity: "player",
    getKey: (item) => item.userId,
    wsClient,
    fetchInitial,
  });
}
