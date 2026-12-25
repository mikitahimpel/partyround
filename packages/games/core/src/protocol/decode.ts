import { Effect, Predicate, Result, Schema } from "effect";
import { ProtocolError } from "./protocol-error";

const JsonText = Schema.fromJsonString(Schema.Unknown);
const STRICT = { onExcessProperty: "error" } as const;

export interface TaggedMessageSchema<T> extends Schema.Codec<T, unknown> {
  readonly cases: Record<string, unknown>;
}

const malformed = (message: string) => new ProtocolError({ reason: "MalformedMessage", message });

const parseJson = (raw: string) =>
  Schema.decodeUnknownResult(JsonText)(raw).pipe(
    Result.mapError((error) => malformed(String(error.issue))),
  );

const checkKnownTag = (schema: TaggedMessageSchema<unknown>) => (json: unknown) => {
  const tag = Predicate.hasProperty(json, "_tag") ? json._tag : undefined;
  if (Predicate.isString(tag) && Object.hasOwn(schema.cases, tag)) return Result.succeed(json);
  return Result.fail(
    new ProtocolError({ reason: "UnknownMessage", message: `Unknown message: ${String(tag)}` }),
  );
};

const decodeJson =
  <T>(schema: TaggedMessageSchema<T>) =>
  (json: unknown) =>
    Schema.decodeUnknownResult(
      schema,
      STRICT,
    )(json).pipe(Result.mapError((error) => malformed(String(error.issue))));

export const decodeMessageResult =
  <T>(schema: TaggedMessageSchema<T>) =>
  (raw: string): Result.Result<T, ProtocolError> =>
    parseJson(raw).pipe(Result.flatMap(checkKnownTag(schema)), Result.flatMap(decodeJson(schema)));

export const decodeMessage = <T>(schema: TaggedMessageSchema<T>) => {
  const decode = decodeMessageResult(schema);
  return Effect.fn("decodeMessage")(function* (raw: string) {
    return yield* Effect.fromResult(decode(raw));
  });
};

export const encodeMessage =
  <T>(schema: Schema.Codec<T, unknown>) =>
  (message: T): string =>
    Schema.encodeSync(Schema.fromJsonString(schema))(message);
