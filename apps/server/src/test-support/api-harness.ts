import { Effect, Layer, Option } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import { HttpApiBuilder, HttpApiMiddleware } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { AuthenticationLive } from "../lib/http/authentication";
import { ApiHandlersLive } from "../lib/http/handlers";
import {
  fakeAiGateway,
  fakeAiOperations,
  fakeAiQuota,
  fakeAuthConfig,
  fakeAuthService,
  fakeConnectedApps,
  fakeRoomGateway,
  fakeRoomService,
  fakeUserService,
} from "./fakes";
import { memoryDisplayService } from "./display-fakes";
import { libraryServices } from "./library-fakes";

type Fakes = {
  readonly auth?: ReturnType<typeof fakeAuthService>;
  readonly rooms?: ReturnType<typeof fakeRoomService>;
  readonly users?: ReturnType<typeof fakeUserService>;
  readonly gateway?: ReturnType<typeof fakeRoomGateway>;
  readonly ai?: ReturnType<typeof fakeAiGateway>;
  readonly quota?: ReturnType<typeof fakeAiQuota>;
  readonly displays?: ReturnType<typeof memoryDisplayService>;
  readonly library?: ReturnType<typeof libraryServices>;
  readonly connectedApps?: ReturnType<typeof fakeConnectedApps>;
};

export type ApiCall = {
  readonly method?: string;
  readonly path: string;
  readonly body?: unknown;
  readonly userId?: string;
  readonly headers?: Record<string, string>;
};

export type ApiAnswer = {
  readonly status: number;
  readonly body: unknown;
};

const servicesFrom = (fakes: Fakes) => {
  const base = Layer.mergeAll(
    fakes.auth ?? fakeAuthService(),
    fakes.rooms ?? fakeRoomService(),
    fakes.users ?? fakeUserService(),
    fakes.gateway ?? fakeRoomGateway(),
    fakes.ai ?? fakeAiGateway(Option.some(fakeAiOperations())),
    fakes.quota ?? fakeAiQuota(),
    fakes.displays ?? memoryDisplayService(),
    fakes.connectedApps ?? fakeConnectedApps(),
    fakeAuthConfig(),
  );
  return (fakes.library ?? libraryServices()).pipe(Layer.provideMerge(base));
};

const toRequest = (call: ApiCall) => {
  const headers = new Headers(call.headers);
  if (call.userId) headers.set("cookie", `session=${call.userId}`);
  if (call.body !== undefined) headers.set("content-type", "application/json");
  return new Request(`http://localhost${call.path}`, {
    method: call.method ?? "GET",
    headers,
    body: call.body === undefined ? undefined : JSON.stringify(call.body),
  });
};

const readBody = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  return text.length === 0 ? null : JSON.parse(text);
};

export const makeTestApi = (fakes: Fakes = {}) => {
  const layer = HttpApiBuilder.layer(PartyRoundApi).pipe(
    Layer.provide(ApiHandlersLive),
    Layer.provide(AuthenticationLive),
    Layer.provide(HttpApiMiddleware.layerProblemDetails({ includeDetails: true })),
    Layer.provide(servicesFrom(fakes)),
    Layer.provide(HttpServer.layerServices),
  );
  const web = HttpRouter.toWebHandler(layer, { disableLogger: true });

  return (call: ApiCall) =>
    Effect.promise(async (): Promise<ApiAnswer> => {
      const response = await web.handler(toRequest(call));
      return { status: response.status, body: await readBody(response) };
    });
};
