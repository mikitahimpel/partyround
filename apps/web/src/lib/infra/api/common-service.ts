import { getContext, setContext } from "svelte";
import { PUBLIC_COMMON_SERVER_URL } from "$env/static/public";
import { createORPCClient } from "@orpc/client";
import {  RPCLink } from "@orpc/client/fetch";
import type { RouterClient } from "@orpc/server";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import type { AppRouter } from "../../../../../common-service/src/app-router";

function buildCommonServiceClient() {
  const client: RouterClient<AppRouter> = createORPCClient(
    new RPCLink({
      url: `${PUBLIC_COMMON_SERVER_URL}/api`
    }),
  );
  return client;
}

const COMMON_SERVICE_CLIENT_TOKEN = Symbol("COMMON_SERVICE_CLIENT_TOKEN");

export const provideCommonServiceClient = () =>
  setContext(COMMON_SERVICE_CLIENT_TOKEN, buildCommonServiceClient());

export const injectCommonServiceClient = () =>
  getContext<ReturnType<typeof buildCommonServiceClient>>(COMMON_SERVICE_CLIENT_TOKEN);

function buildCommonServiceQueryClient() {
  return createTanstackQueryUtils(injectCommonServiceClient());
}

const COMMON_SERVICE_QUERY_TOKEN = Symbol("COMMON_SERVICE_QUERY_TOKEN");

export const provideCommonServiceQueryClient = () =>
  setContext(COMMON_SERVICE_QUERY_TOKEN, buildCommonServiceQueryClient());

export const injectCommonServiceQueryClient = () =>
  getContext<ReturnType<typeof buildCommonServiceQueryClient>>(COMMON_SERVICE_QUERY_TOKEN);
