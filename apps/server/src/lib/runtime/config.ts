import { Config, Context, Effect, Layer, Option, Redacted } from "effect";
import type { AiModelConfig } from "../modules/game";

const splitOrigins = (value: string): ReadonlyArray<string> =>
  value
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

const authConfig = Config.all({
  secret: Config.option(Config.Redacted("BETTER_AUTH_SECRET")),
  baseUrl: Config.option(Config.String("BETTER_AUTH_URL")),
  trustedOrigins: Config.String("BETTER_AUTH_TRUSTED_ORIGINS").pipe(
    Config.withDefault(""),
    Config.map(splitOrigins),
  ),
  diagnosticToken: Config.option(Config.Redacted("DIAGNOSTIC_TOKEN")),
});

export type AuthConfigShape = Config.Success<typeof authConfig>;

export class AuthConfig extends Context.Service<AuthConfig, AuthConfigShape>()("AuthConfig") {
  static readonly layer = Layer.effect(AuthConfig, authConfig);
}

export const authSecret = (config: AuthConfigShape): string | undefined =>
  Option.getOrUndefined(Option.map(config.secret, Redacted.value));

const aiModel = Config.all({
  google: Config.option(Config.Redacted("GOOGLE_AI_API_KEY")),
  anthropic: Config.option(Config.Redacted("ANTHROPIC_API_KEY")),
});

type AiKeys = Config.Success<typeof aiModel>;

export const selectAiModel = (keys: AiKeys): Option.Option<AiModelConfig> => {
  if (Option.isSome(keys.google)) {
    return Option.some({ provider: "google", apiKey: Redacted.value(keys.google.value) });
  }
  return Option.map(keys.anthropic, (key) => ({
    provider: "anthropic" as const,
    apiKey: Redacted.value(key),
  }));
};

export class AiConfig extends Context.Service<
  AiConfig,
  { readonly model: Option.Option<AiModelConfig> }
>()("AiConfig") {
  static readonly layer = Layer.effect(
    AiConfig,
    Effect.map(aiModel, (keys) => ({ model: selectAiModel(keys) })),
  );
}
