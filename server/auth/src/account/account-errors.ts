import { Schema } from "effect";

/** The action changes how the account signs in, and the session is older than the window. */
export class RecentSignInRequiredError extends Schema.TaggedError<RecentSignInRequiredError>()(
  "RecentSignInRequiredError",
  { message: Schema.String },
) {}

/** Removing this method would leave the account with no way to sign in. */
export class LastSignInMethodError extends Schema.TaggedError<LastSignInMethodError>()(
  "LastSignInMethodError",
  { message: Schema.String },
) {}

export class SignInMethodNotFoundError extends Schema.TaggedError<SignInMethodNotFoundError>()(
  "SignInMethodNotFoundError",
  { methodId: Schema.String },
) {}

export class PasswordAlreadySetError extends Schema.TaggedError<PasswordAlreadySetError>()(
  "PasswordAlreadySetError",
  { message: Schema.String },
) {}

export class EmailAlreadyVerifiedError extends Schema.TaggedError<EmailAlreadyVerifiedError>()(
  "EmailAlreadyVerifiedError",
  { message: Schema.String },
) {}

/** No mail is configured where this runs, so nothing can be sent. */
export class EmailUnavailableError extends Schema.TaggedError<EmailUnavailableError>()(
  "EmailUnavailableError",
  { message: Schema.String },
) {}

export class MailerError extends Schema.TaggedError<MailerError>()("MailerError", {
  message: Schema.String,
}) {}
