import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { CurrentUser, type SessionUser } from "@partyround/protocol-auth";
import { UserService } from "@partyround/server-auth";
import { toApiError } from "./api-errors";

const redactFor = (requester: SessionUser) => (user: SessionUser) => ({
  ...user,
  email: user.id === requester.id ? user.email : null,
});

export const SessionHandlersLive = HttpApiBuilder.group(PartyRoundApi, "session", (handlers) =>
  Effect.gen(function* () {
    const users = yield* UserService;

    return handlers
      .handle("currentUser", () => Effect.service(CurrentUser))
      .handle("listUsers", ({ query }) =>
        Effect.gen(function* () {
          const requester = yield* CurrentUser;
          const found = yield* users.getByIds(query.ids ?? []);
          return found.map(redactFor(requester));
        }).pipe(Effect.catch(toApiError)),
      );
  }),
);
