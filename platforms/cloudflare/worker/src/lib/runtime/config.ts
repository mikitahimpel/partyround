import { Config, Context, Effect, Layer, Option, Redacted } from "effect";
import { type AiModelConfig } from "@partyround/server-ai";
import { DEFAULT_IMAGE_MODEL, type ImageModelConfig } from "@partyround/server-images";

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
  // Sign-in with Google is offered only where its OAuth client is configured.
  google: Config.option(
    Config.all({
      clientId: Config.String("GOOGLE_CLIENT_ID"),
      clientSecret: Config.Redacted("GOOGLE_CLIENT_SECRET"),
    }),
  ),
});

export type AuthConfigShape = Config.Success<typeof authConfig>;

export class AuthConfig extends Context.Service<AuthConfig, AuthConfigShape>()("AuthConfig") {
  static readonly layer = Layer.effect(AuthConfig, authConfig);
}

/** better-auth's social providers for the configured OAuth clients. */
export const socialProviders = (config: AuthConfigShape) =>
  Option.match(config.google, {
    onNone: () => ({}),
    onSome: ({ clientId, clientSecret }) => ({
      google: { clientId, clientSecret: Redacted.value(clientSecret) },
    }),
  });

export const authSecret = (config: AuthConfigShape): string | undefined =>
  Option.getOrUndefined(Option.map(config.secret, Redacted.value));

const emailConfig = Config.all({
  // The sender of confirmation and reset mail, on a domain onboarded to Cloudflare Email Sending.
  // Without it no mail is sent and the web app hides what would need it.
  from: Config.option(Config.String("EMAIL_FROM")),
});

export class EmailConfig extends Context.Service<EmailConfig, Config.Success<typeof emailConfig>>()(
  "EmailConfig",
) {
  static readonly layer = Layer.effect(EmailConfig, emailConfig);
}

const aiModel = Config.all({
  google: Config.option(Config.Redacted("GOOGLE_AI_API_KEY")),
  anthropic: Config.option(Config.Redacted("ANTHROPIC_API_KEY")),
});

type AiKeys = Config.Success<typeof aiModel>;

// Text comes from Claude; Gemini writes text only where no Anthropic key is set.
export const selectAiModel = (keys: AiKeys): Option.Option<AiModelConfig> => {
  if (Option.isSome(keys.anthropic)) {
    return Option.some({ provider: "anthropic", apiKey: Redacted.value(keys.anthropic.value) });
  }
  return Option.map(keys.google, (key) => ({
    provider: "google" as const,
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

const imageModel = Config.all({
  apiKey: Config.option(Config.Redacted("GOOGLE_AI_API_KEY")),
  model: Config.String("IMAGE_MODEL").pipe(Config.withDefault(DEFAULT_IMAGE_MODEL)),
});

// Pictures come from Google's image model; without its key there is no drawing, and the web app
// hides the button (the web Worker's IMAGE_GENERATION flag).
export class ImageConfig extends Context.Service<
  ImageConfig,
  { readonly model: Option.Option<ImageModelConfig> }
>()("ImageConfig") {
  static readonly layer = Layer.effect(
    ImageConfig,
    Effect.map(imageModel, ({ apiKey, model }) => ({
      model: Option.map(apiKey, (key) => ({ apiKey: key, model })),
    })),
  );
}
