import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { RoomGateway } from "../modules/room";
import { toApiError } from "./api-errors";
import { requestHeaders } from "./authentication";

export const GamesHandlersLive = HttpApiBuilder.group(PartyRoundApi, "games", (handlers) =>
  Effect.gen(function* () {
    const gateway = yield* RoomGateway;

    return handlers.handle("state", ({ params }) =>
      Effect.gen(function* () {
        const headers = yield* requestHeaders;
        return yield* gateway.state(params.code, headers);
      }).pipe(Effect.catch(toApiError)),
    );
  }),
);
