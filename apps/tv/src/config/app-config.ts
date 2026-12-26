import { Schema } from "effect";

// `pnpm dev` serves the web app here and proxies `/api` to the API Worker.
const DEFAULT_WEB_URL = "http://localhost:5173";
const API_PATH = "/api";

const HttpUrl = Schema.String.check(Schema.isPattern(/^https?:\/\/[^/]+/));
const DisplayModeName = Schema.Literals(["live", "demo"]);

const AppEnv = Schema.Struct({
  webUrl: Schema.optional(HttpUrl),
  apiUrl: Schema.optional(HttpUrl),
  display: Schema.optional(DisplayModeName),
});
export interface RawAppEnv {
  readonly webUrl?: string | undefined;
  readonly apiUrl?: string | undefined;
  readonly display?: string | undefined;
}

export interface AppConfig {
  readonly webUrl: string;
  readonly apiUrl: string;
  readonly startsIn: typeof DisplayModeName.Type;
}

const withoutTrailingSlash = (url: string) => url.replace(/\/+$/, "");

/** Fails loudly on a malformed URL: a TV pointed at the wrong server shows nothing useful. */
export const readAppConfig = (env: RawAppEnv): AppConfig => {
  const decoded = Schema.decodeUnknownSync(AppEnv)(env);
  const webUrl = withoutTrailingSlash(decoded.webUrl ?? DEFAULT_WEB_URL);
  return {
    webUrl,
    apiUrl: withoutTrailingSlash(decoded.apiUrl ?? `${webUrl}${API_PATH}`),
    startsIn: decoded.display ?? "live",
  };
};

const emptyToUndefined = (value: string | undefined) => (value === "" ? undefined : value);

export const appConfig: AppConfig = readAppConfig({
  webUrl: emptyToUndefined(process.env.EXPO_PUBLIC_PARTYROUND_WEB_URL),
  apiUrl: emptyToUndefined(process.env.EXPO_PUBLIC_PARTYROUND_API_URL),
  display: emptyToUndefined(process.env.EXPO_PUBLIC_PARTYROUND_DISPLAY),
});

export const pairUrlOf = (config: AppConfig, code: string): string =>
  `${config.webUrl}/app/pair?code=${encodeURIComponent(code)}`;

export const joinUrlOf = (config: AppConfig, roomCode: string): string =>
  `${config.webUrl}/join/${encodeURIComponent(roomCode)}`;
