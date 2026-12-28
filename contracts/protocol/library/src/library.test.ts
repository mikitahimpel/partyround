import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { CreatePackPayload, GameNightDraft, PackDraft } from "./library";
import { STRICT_PARSE_OPTIONS } from "@partyround/protocol-http";

const decodeDraft = Schema.decodeUnknownResult(PackDraft);

const rolesDraft = {
  gameId: "who-am-i",
  title: "Heroes",
  language: "en",
  content: { roles: [{ name: "Batman" }, { name: "Robin" }] },
};

describe("library payloads", () => {
  it("checks the content with the game named by gameId", () => {
    expect(Result.isSuccess(decodeDraft(rolesDraft))).toBe(true);
    const asQuiz = decodeDraft({ ...rolesDraft, gameId: "quiz" });
    expect(Result.isFailure(asQuiz)).toBe(true);
  });

  it("names the field that broke the game's rules", () => {
    const repeated = {
      ...rolesDraft,
      content: { roles: [{ name: "Batman" }, { name: "BATMAN" }] },
    };
    const result = decodeDraft(repeated);
    const message = Result.isFailure(result) ? result.failure.message : "";
    expect(message).toContain('["content"]["roles"][1]["name"]');
  });

  it("refuses unknown fields in a strict create", () => {
    const decode = Schema.decodeUnknownResult(CreatePackPayload);
    expect(Result.isSuccess(decode({ ...rolesDraft, source: "mcp" }))).toBe(true);
    expect(Result.isFailure(decode({ ...rolesDraft, extra: 1 }, STRICT_PARSE_OPTIONS))).toBe(true);
  });

  it("plans 1–12 rounds with each game's own settings", () => {
    const decode = Schema.decodeUnknownResult(GameNightDraft);
    const round = { gameId: "signal", packId: "p1", settings: { cycles: 2 } };
    expect(Result.isSuccess(decode({ title: "Friday", rounds: [round] }))).toBe(true);
    expect(Result.isFailure(decode({ title: "Friday", rounds: [] }))).toBe(true);
    const tooMany = Array.from({ length: 13 }, () => round);
    expect(Result.isFailure(decode({ title: "Friday", rounds: tooMany }))).toBe(true);
    const badCycles = { ...round, settings: { cycles: 9 } };
    expect(Result.isFailure(decode({ title: "Friday", rounds: [badCycles] }))).toBe(true);
  });
});
