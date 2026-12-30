import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { PartyRoundApi } from "@partyround/protocol";
import { CurrentUser, RecentSignInRequired } from "@partyround/protocol-auth";
import { type ApiError, Forbidden } from "@partyround/protocol-http";
import { AccountService, type RecentSignInRequiredError } from "@partyround/server-auth";
import { type DomainError, toApiError } from "./api-errors";
import { requestHeaders } from "./authentication";

const guestRefused = new Forbidden({ message: "Guests have no account to manage" });

// The middleware accepted the request; guests carry a token of their own, not an account.
const accountHeaders = Effect.gen(function* () {
  const user = yield* CurrentUser;
  if (user.isGuest) return yield* guestRefused;
  return yield* requestHeaders;
});

// The account screen tells this refusal apart from the others: it asks the user to sign in again.
const toAccountError = (
  error: DomainError | ApiError | RecentSignInRequiredError,
): Effect.Effect<never, ApiError | RecentSignInRequired> =>
  error._tag === "RecentSignInRequiredError"
    ? Effect.fail(new RecentSignInRequired({ message: error.message }))
    : toApiError(error);

export const AccountHandlersLive = HttpApiBuilder.group(PartyRoundApi, "account", (handlers) =>
  Effect.gen(function* () {
    const account = yield* AccountService;

    return handlers
      .handle("signIn", () =>
        Effect.flatMap(accountHeaders, account.signIn).pipe(Effect.catch(toApiError)),
      )
      .handle("setPassword", ({ payload }) =>
        Effect.flatMap(accountHeaders, (headers) =>
          account.setPassword(headers, payload.password),
        ).pipe(Effect.catch(toAccountError)),
      )
      .handle("unlink", ({ params }) =>
        Effect.flatMap(accountHeaders, (headers) => account.unlink(headers, params.methodId)).pipe(
          Effect.catch(toAccountError),
        ),
      )
      .handle("sendVerification", () =>
        Effect.flatMap(accountHeaders, account.sendVerification).pipe(Effect.catch(toApiError)),
      );
  }),
);
