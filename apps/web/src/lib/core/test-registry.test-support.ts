import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { AtomRegistry } from "effect/reactivity";
import { httpTransportAtom, sessionConfigAtom } from "@partyround/client-session";

export type RecordedRequest = {
  readonly url: string;
  readonly method: string;
  readonly body: unknown;
  readonly authorization: string | null;
};

export type FakeFetch = (request: RecordedRequest) => Response | Promise<Response>;

const API_URL = "http://localhost/api";

const recordRequest = async (input: RequestInfo | URL, init?: RequestInit) => {
  const request = new Request(input, init);
  const text = await request.text();
  return {
    url: request.url,
    method: request.method,
    body: text ? (JSON.parse(text) as unknown) : undefined,
    authorization: request.headers.get("authorization"),
  } satisfies RecordedRequest;
};

// A registry whose HTTP calls reach `respond` instead of the network.
export const makeTestRegistry = (respond: FakeFetch = () => Response.json({})) => {
  const requests: Array<RecordedRequest> = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const request = await recordRequest(input, init);
    requests.push(request);
    return respond(request);
  };
  const transport = Layer.merge(FetchHttpClient.layer, Layer.succeed(FetchHttpClient.Fetch, fetch));
  const registry = AtomRegistry.make({
    initialValues: [
      [httpTransportAtom, transport],
      [sessionConfigAtom, { apiUrl: API_URL }],
    ],
  });
  return { registry, requests };
};
