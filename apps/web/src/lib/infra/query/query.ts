import { QueryCache, QueryClient } from "@tanstack/svelte-query";
import { orpc } from "../api";
import { isArraysEqual } from "$lib/common/array";

const queryCache = new QueryCache();

queryCache.subscribe(async ({ type, query }) => {
  try {
    if (type === "added") {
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
            query.state.data.map((player) =>
              player.id === message.id ? message : player,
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
