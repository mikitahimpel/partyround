/* eslint-disable @typescript-eslint/no-explicit-any */
import { createQuery, type CreateQueryResult } from "@tanstack/svelte-query";
import type {
  ProcedureUtils,
  experimental_StreamedQueryOutput,
} from "@orpc/tanstack-query";
import type { ClientContext } from "@orpc/client";

export function createStreamedQuery<
  TClientContext extends ClientContext,
  TInput,
  TOutput,
  TError,
  TQueryFnData = experimental_StreamedQueryOutput<TOutput>,
  TSelectData = TQueryFnData,
>(
  procedure: ProcedureUtils<TClientContext, TInput, TOutput, TError>,
  ...rest: Parameters<
    ProcedureUtils<
      TClientContext,
      TInput,
      TOutput,
      TError
    >["experimental_streamedOptions"]
  >
): CreateQueryResult<TSelectData, TError> {
  const options = procedure.experimental_streamedOptions(...(rest as any));
  return createQuery<TQueryFnData, TError, TSelectData>({
    select: (data: any) => data[0],
    queryFnOptions: {
      maxChunks: 1,
    },
    ...options,
  } as any);
}
