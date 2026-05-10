import { Schema } from "effect";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthFieldSchemas = {
  hostName: Schema.Trim.pipe(
    Schema.nonEmptyString({ message: () => "Name is required" }),
    Schema.minLength(2, { message: () => "Name must be at least 2 characters" }),
  ),
  email: Schema.Trim.pipe(
    Schema.nonEmptyString({ message: () => "Email is required" }),
    Schema.pattern(EMAIL_PATTERN, { message: () => "Enter a valid email address" }),
  ),
  loginPassword: Schema.String.pipe(
    Schema.nonEmptyString({ message: () => "Password is required" }),
  ),
  signupPassword: Schema.String.pipe(
    Schema.nonEmptyString({ message: () => "Password is required" }),
    Schema.minLength(6, { message: () => "Password must be at least 6 characters" }),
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

export type LoginFormValue = Schema.Schema.Type<typeof LoginFormSchema>;
export type SignupFormValue = Schema.Schema.Type<typeof SignupFormSchema>;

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

export function validateField<S extends Schema.Schema.AnyNoContext>(
  schema: S,
  value: unknown,
): string | undefined {
  const result = Schema.decodeUnknownEither(schema)(value);
  return result._tag === "Left" ? getValidationMessage(result.left) : undefined;
}

export function decodeForm<S extends Schema.Schema.AnyNoContext>(
  schema: S,
  value: unknown,
): Schema.Schema.Type<S> {
  const result = Schema.decodeUnknownEither(schema)(value);
  if (result._tag === "Right") return result.right;
  throw new Error(getValidationMessage(result.left));
}
