import { Config, Redacted, Schema } from "effect";

const AUTH_SECRET = "BETTER_AUTH_SECRET";
const AUTH_URL = "BETTER_AUTH_URL";

// better-auth derives its session and cookie keys from this secret; 32 characters is the
// shortest it accepts without warning.
const MINIMUM_AUTH_SECRET_LENGTH = 32;
const REPEATED_CHARACTER = /^(.)\1+$/;
const PLACEHOLDER_SECRET = /^(change|replace)[-_ ]?me/i;
const LOOPBACK_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "0.0.0.0"]);

export interface ProductionAuthConfig {
  readonly secret: Redacted.Redacted<string>;
  readonly url: URL;
}

const isLoopbackHostname = (hostname: string): boolean => {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return LOOPBACK_HOSTNAMES.has(normalized) || normalized.endsWith(".localhost");
};

/** Every reason `secret` cannot sign production sessions; empty when it can. */
export const authSecretProblems = (secret: string | undefined): ReadonlyArray<string> => {
  if (!secret) {
    return [`${AUTH_SECRET} is required`];
  }
  const problems: Array<string> = [];
  if (secret !== secret.trim()) {
    problems.push(`${AUTH_SECRET} must not have leading or trailing whitespace`);
  }
  if (secret.length < MINIMUM_AUTH_SECRET_LENGTH) {
    problems.push(`${AUTH_SECRET} must contain at least ${MINIMUM_AUTH_SECRET_LENGTH} characters`);
  }
  if (REPEATED_CHARACTER.test(secret) || PLACEHOLDER_SECRET.test(secret)) {
    problems.push(`${AUTH_SECRET} must not be a placeholder value`);
  }
  return problems;
};

/** Every reason `value` is not a public HTTPS origin for production; empty when it is. */
export const publicHttpsUrlProblems = (
  value: string | undefined,
  name: string,
): ReadonlyArray<string> => {
  if (!value?.trim()) {
    return [`${name} is required`];
  }
  const url = URL.parse(value);
  if (url === null) {
    return [`${name} must be an absolute URL`];
  }
  const problems: Array<string> = [];
  if (url.protocol !== "https:") {
    problems.push(`${name} must use https`);
  }
  if (isLoopbackHostname(url.hostname)) {
    problems.push(`${name} must not use a localhost or loopback host in production`);
  }
  if (url.username || url.password) {
    problems.push(`${name} must not contain credentials`);
  }
  if (url.search || url.hash) {
    problems.push(`${name} must not contain a query string or fragment`);
  }
  return problems;
};

/** A string setting that must be a public HTTPS URL; `name` labels its messages. */
export const PublicHttpsUrl = (name: string) =>
  Schema.String.check(Schema.makeFilter((value: string) => publicHttpsUrlProblems(value, name)));

// Both keys are optional so that a missing one is reported with the others, in one message.
const ProductionAuthSettings = Schema.Struct({
  [AUTH_SECRET]: Schema.optionalKey(Schema.String),
  [AUTH_URL]: Schema.optionalKey(Schema.String),
}).check(
  Schema.makeFilter((settings) => [
    ...authSecretProblems(settings[AUTH_SECRET]).map((issue) => ({ path: [AUTH_SECRET], issue })),
    ...publicHttpsUrlProblems(settings[AUTH_URL], AUTH_URL).map((issue) => ({
      path: [AUTH_URL],
      issue,
    })),
  ]),
);

/**
 * The auth settings a production Worker cannot run without. Fails with a `ConfigError` that
 * lists every problem; messages name the setting and never echo its value.
 */
export const productionAuthConfig: Config.Config<ProductionAuthConfig> = Config.schema(
  ProductionAuthSettings,
).pipe(
  Config.map((settings): ProductionAuthConfig => ({
    secret: Redacted.make(settings[AUTH_SECRET] ?? ""),
    url: new URL(settings[AUTH_URL] ?? ""),
  })),
);
