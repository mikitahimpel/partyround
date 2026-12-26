import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { makeClientMessageSchema } from "./client-message";
import { decodeMessageResult, encodeMessage } from "./decode";

const Action = Schema.TaggedUnion({ Say: { text: Schema.String } });
const ClientMessage = makeClientMessageSchema(Action);
const decode = decodeMessageResult(ClientMessage);

const reasonOf = (raw: string) => {
  const result = decode(raw);
  return Result.isFailure(result) ? result.failure.reason : "OK";
};

describe("client message decoding", () => {
  it("decodes room commands and game actions", () => {
    expect(reasonOf(JSON.stringify({ _tag: "Room", command: { _tag: "Ready" } }))).toBe("OK");
    expect(reasonOf(JSON.stringify({ _tag: "Game", action: { _tag: "Say", text: "hi" } }))).toBe(
      "OK",
    );
  });

  it("rejects unknown message tags with UnknownMessage", () => {
    expect(reasonOf(JSON.stringify({ _tag: "Mutation", payload: 1 }))).toBe("UnknownMessage");
    expect(reasonOf(JSON.stringify({ type: "action", action: "start" }))).toBe("UnknownMessage");
  });

  it("rejects bad JSON, unknown actions and extra fields as MalformedMessage", () => {
    expect(reasonOf("{")).toBe("MalformedMessage");
    expect(reasonOf(JSON.stringify({ _tag: "Game", action: { _tag: "Shout" } }))).toBe(
      "MalformedMessage",
    );
    const extra = { _tag: "Game", action: { _tag: "Say", text: "hi", extra: 1 } };
    expect(reasonOf(JSON.stringify(extra))).toBe("MalformedMessage");
  });

  it("round-trips through encodeMessage", () => {
    const message = { _tag: "Game", action: { _tag: "Say", text: "hi" } } as const;
    expect(Result.getOrThrow(decode(encodeMessage(ClientMessage)(message)))).toEqual(message);
  });
});
