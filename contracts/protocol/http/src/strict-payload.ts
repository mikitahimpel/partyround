import { HttpApi } from "effect/http-api";

export const STRICT_PARSE_OPTIONS = { onExcessProperty: "error" } as const;

export const strictPayload = HttpApi.PayloadParseOptions;
