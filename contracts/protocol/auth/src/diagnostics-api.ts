import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { ApiErrors } from "@partyround/protocol-http";

export const AuthProbe = Schema.Union([
  Schema.TaggedStruct("Responded", {
    status: Schema.Int,
    contentType: Schema.NullOr(Schema.String),
  }),
  Schema.TaggedStruct("Threw", { errorName: Schema.String }),
]);
export type AuthProbe = typeof AuthProbe.Type;

export const LastAuthApiError = Schema.Struct({
  name: Schema.optional(Schema.String),
  status: Schema.optional(Schema.String),
});

export const AuthDiagnostics = Schema.Struct({
  authProbe: AuthProbe,
  lastAuthApiError: Schema.NullOr(LastAuthApiError),
});
export type AuthDiagnostics = typeof AuthDiagnostics.Type;

export const DiagnosticsApi = HttpApiGroup.make("diagnostics").add(
  HttpApiEndpoint.get("auth", "/diagnostics/auth", {
    headers: { "x-diagnostic-token": Schema.optional(Schema.String) },
    success: AuthDiagnostics,
    error: ApiErrors,
  }),
);
