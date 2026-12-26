import { vi } from "vitest";
import { createApiClient, type ApiClient } from "./api-client";

export const TEST_API_BASE = "http://localhost/api";

export type RecordedRequest = {
  readonly method: string;
  readonly path: string;
  readonly headers: Headers;
  readonly body: unknown;
};

type Responder = (request: RecordedRequest) => Response;

const readJsonBody = async (request: Request): Promise<unknown> => {
  const text = await request.text();
  return text.length === 0 ? undefined : JSON.parse(text);
};

const record = async (request: Request): Promise<RecordedRequest> => {
  const url = new URL(request.url);
  return {
    method: request.method,
    path: `${url.pathname}${url.search}`,
    headers: request.headers,
    body: await readJsonBody(request),
  };
};

export function createRecordingApiClient(respond: Responder = () => Response.json({})) {
  const requests: Array<RecordedRequest> = [];
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const recorded = await record(new Request(input, init));
    requests.push(recorded);
    return respond(recorded);
  });
  const apiClient = createApiClient(TEST_API_BASE, { fetch });
  return { apiClient, requests, fetch };
}

export function createStubApiClient() {
  return {
    call: vi.fn(),
    postAuth: vi.fn(),
  } satisfies ApiClient;
}
