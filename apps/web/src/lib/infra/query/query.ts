import { QueryCache, QueryClient } from "@tanstack/svelte-query";
import type { Player } from "@who-am-i/core";
import { isArraysEqual } from "$lib/common/array-utils";
import { injectORPC } from "../api";

const queryCache = new QueryCache();

queryCache.subscribe(async ({ type, query }) => {
  try {
    if (type === "added") {
      const orpc = injectORPC();
      if (isArraysEqual(orpc.player.all.key()[0], query.queryKey[0])) {
        for await (const message of await orpc.player.onAdded.call(
          undefined,
        )) {
          query.setData([...query.state.data, message]);
        }

        for await (const message of await orpc.player.onUpdated.call(
          undefined,
        )) {
          query.setData(
            query.state.data.map((player: Player) =>
              player.userId === message.userId ? message : player,
            ),
          );
        }
      }
    }
  } catch (error) {
    console.error(error);
  }
});

export const queryClient = new QueryClient({
  queryCache,
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchInterval: false,
      refetchIntervalInBackground: false,
    },
  },
});
