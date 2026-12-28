import { Schema, SchemaTransformation } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { ApiErrors, STRICT_PARSE_OPTIONS, strictPayload } from "@partyround/protocol-http";
import { Authentication, SessionUser } from "./session";

const MAX_LOOKUP_IDS = 50;

export const UserIds = Schema.Array(Schema.String.check(Schema.isNonEmpty())).check(
  Schema.isMaxLength(MAX_LOOKUP_IDS),
);

const splitIds = (value: string): ReadonlyArray<string> =>
  value
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0);

export const CommaSeparatedIds = Schema.String.pipe(
  Schema.decodeTo(
    UserIds,
    SchemaTransformation.transform<ReadonlyArray<string>, string>({
      decode: splitIds,
      encode: (ids: ReadonlyArray<string>) => ids.join(","),
    }),
  ),
);

/** A guest's id and a freshly signed token for it. */
export const GuestSession = Schema.Struct({ userId: Schema.String, token: Schema.String });
export type GuestSession = typeof GuestSession.Type;

export const SessionApi = HttpApiGroup.make("session")
  .add(
    // A guest with a token the server still accepts gets the same id with a full lifetime.
    HttpApiEndpoint.post("renewGuestToken", "/session/guest-token", {
      success: GuestSession,
      error: ApiErrors,
    }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
    HttpApiEndpoint.get("currentUser", "/users/me", {
      success: SessionUser,
      error: ApiErrors,
    }),
    HttpApiEndpoint.get("listUsers", "/users", {
      query: { ids: Schema.optional(CommaSeparatedIds) },
      success: Schema.Array(SessionUser),
      error: ApiErrors,
    }),
  )
  .middleware(Authentication);
