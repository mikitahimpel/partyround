import { Result, Schema } from "effect";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthFieldSchemas = {
  hostName: Schema.Trim.check(
    Schema.isNonEmpty({ message: "Name is required" }),
    Schema.isMinLength(2, { message: "Name must be at least 2 characters" }),
  ),
  email: Schema.Trim.check(
    Schema.isNonEmpty({ message: "Email is required" }),
    Schema.isPattern(EMAIL_PATTERN, { message: "Enter a valid email address" }),
  ),
  loginPassword: Schema.String.check(Schema.isNonEmpty({ message: "Password is required" })),
  signupPassword: Schema.String.check(
    Schema.isNonEmpty({ message: "Password is required" }),
    Schema.isMinLength(6, { message: "Password must be at least 6 characters" }),
  ),
  // better-auth's own minimum, which a reset or a new password must meet.
  newPassword: Schema.String.check(
    Schema.isNonEmpty({ message: "Password is required" }),
    Schema.isMinLength(8, { message: "Password must be at least 8 characters" }),
  ),
} as const;

export const LoginFormSchema = Schema.Struct({
  email: AuthFieldSchemas.email,
  password: AuthFieldSchemas.loginPassword,
});

export const SignupFormSchema = Schema.Struct({
  name: AuthFieldSchemas.hostName,
  email: AuthFieldSchemas.email,
  password: AuthFieldSchemas.signupPassword,
});

export type LoginFormValue = typeof LoginFormSchema.Type;
export type SignupFormValue = typeof SignupFormSchema.Type;

export function getValidationMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "Invalid value";
}

export function validateField<S extends Schema.Decoder<unknown>>(
  schema: S,
  value: unknown,
): string | undefined {
  const result = Schema.decodeUnknownResult(schema)(value);
  return Result.isFailure(result) ? getValidationMessage(result.failure) : undefined;
}

export function decodeForm<S extends Schema.Decoder<unknown>>(
  schema: S,
  value: unknown,
): S["Type"] {
  const result = Schema.decodeUnknownResult(schema)(value);
  if (Result.isSuccess(result)) return result.success;
  throw new Error(getValidationMessage(result.failure));
}
