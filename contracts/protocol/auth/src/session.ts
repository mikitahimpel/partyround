import { Context, Schema } from "effect";
import { HttpApiMiddleware } from "effect/http-api";
import { Internal, Unauthorized } from "@partyround/protocol-http";

export const SessionUser = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  email: Schema.NullOr(Schema.String),
  isGuest: Schema.Boolean,
});
export type SessionUser = typeof SessionUser.Type;

export class CurrentUser extends Context.Service<CurrentUser, SessionUser>()("CurrentUser") {}

export class Authentication extends HttpApiMiddleware.Service<
  Authentication,
  { provides: CurrentUser }
>()("Authentication", { error: [Unauthorized, Internal] }) {}
