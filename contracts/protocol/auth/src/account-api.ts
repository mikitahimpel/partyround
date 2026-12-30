import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api";
import { ApiErrors, STRICT_PARSE_OPTIONS, strictPayload } from "@partyround/protocol-http";
import { Authentication } from "./session";

/** The ways a PartyRound account can sign in. */
export const SignInProvider = Schema.Literals(["password", "google"]);
export type SignInProvider = typeof SignInProvider.Type;

export const SignInMethod = Schema.Struct({
  /** better-auth's account row id, which unlinking names. */
  id: Schema.String,
  provider: SignInProvider,
});
export type SignInMethod = typeof SignInMethod.Type;

/** What the account screen shows about how the user signs in. */
export const AccountSignIn = Schema.Struct({
  email: Schema.String,
  emailVerified: Schema.Boolean,
  methods: Schema.Array(SignInMethod),
  /**
   * Until when, in epoch milliseconds, this session may add or remove a sign-in method. After
   * that the user signs in again first.
   */
  recentSignInEndsAt: Schema.Number,
  /** Google sign-in is configured on this server. */
  googleAvailable: Schema.Boolean,
  /** Mail is configured on this server: address confirmation and password reset work. */
  emailAvailable: Schema.Boolean,
});
export type AccountSignIn = typeof AccountSignIn.Type;

// better-auth's own bounds for a password.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const NewPassword = Schema.Struct({
  password: Schema.String.check(
    Schema.isMinLength(PASSWORD_MIN_LENGTH),
    Schema.isMaxLength(PASSWORD_MAX_LENGTH),
  ),
});

/** The session is too old for this change; signing in again opens a new window. */
export class RecentSignInRequired extends Schema.TaggedError<RecentSignInRequired>()(
  "RecentSignInRequired",
  { message: Schema.String },
  { httpApiStatus: 403 },
) {}

const AccountErrors = [...ApiErrors, RecentSignInRequired] as const;

export const SignInMethodParams = { methodId: Schema.String.check(Schema.isNonEmpty()) };

export const AccountApi = HttpApiGroup.make("account")
  .add(
    HttpApiEndpoint.get("signIn", "/account/sign-in", {
      success: AccountSignIn,
      error: ApiErrors,
    }),
    // For an account that signs in only with Google; changing a password is another flow.
    HttpApiEndpoint.post("setPassword", "/account/password", {
      payload: NewPassword,
      success: HttpApiSchema.NoContent,
      error: AccountErrors,
    }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
    // Refused with Conflict when it is the account's last way to sign in.
    HttpApiEndpoint.delete("unlink", "/account/sign-in/:methodId", {
      params: SignInMethodParams,
      success: HttpApiSchema.NoContent,
      error: AccountErrors,
    }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
    // Sends the confirmation link to the account's own address.
    HttpApiEndpoint.post("sendVerification", "/account/verification-email", {
      success: HttpApiSchema.NoContent,
      error: ApiErrors,
    }).annotate(strictPayload, STRICT_PARSE_OPTIONS),
  )
  .middleware(Authentication);
