import {
  QueryCache,
  QueryClient,
  useQueryClient,
} from "@tanstack/svelte-query";
import type { Player, Role } from "@who-am-i/core";
import { isArraysEqual } from "$lib/common/array-utils";
import { injectGameServiceQueryClient } from "../api";

const queryCache = new QueryCache();

export const provideCacheInvalidator = () => {
  const queryClient = useQueryClient();
  const gameServiceClient = injectGameServiceQueryClient();

  queryClient.getQueryCache().subscribe(async ({ type, query }) => {
    try {
      if (type === "added") {
        if (
          isArraysEqual(
            gameServiceClient.player.all.key()[0],
            query.queryKey[0],
          )
        ) {
          (async () => {
            for await (const message of await gameServiceClient.player.onAdded.call(
              undefined,
            )) {
              query.setData([...query.state.data, message]);
            }
          })();
          (async () => {
            for await (const message of await gameServiceClient.player.onUpdated.call(
              undefined,
            )) {
              query.setData(
                query.state.data.map((player: Player) =>
                  player.userId === message.userId ? message : player,
                ),
              );
            }
          })();
        }
        if (
          isArraysEqual(
            gameServiceClient.game.value.key()[0],
            query.queryKey[0],
          )
        ) {
          (async () => {
            for await (const message of await gameServiceClient.game.onUpdated.call(
              undefined,
            )) {
              query.setData(message);
            }
          })();
        }
        if (
          isArraysEqual(
            gameServiceClient.role.allByRound.key()[0],
            query.queryKey[0],
          )
        ) {
          (async () => {
            for await (const message of await gameServiceClient.role.onUpdated.call(
              undefined,
            )) {
              query.setData(
                query.state.data.map((role: Role) =>
                  role.createdTo === message.createdTo ? message : role,
                ),
              );
            }
          })();
        }
      }
    } catch (error) {
      console.error(error);
    }
  });
};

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
