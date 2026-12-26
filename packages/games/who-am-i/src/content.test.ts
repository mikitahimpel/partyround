import { Arbitrary, Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { assertProperty, configuresCleanly } from "@partyround/game-core/testing";
import { PackRole, WhoAmIContent, WhoAmIPackContent } from "./content";
import { WhoAmI } from "./definition";
import { context, writing } from "./fixtures.test-support";

const decode = Schema.decodeUnknownResult(WhoAmIPackContent);

const issueOf = (input: unknown) => {
  const result = decode(input);
  return Result.isFailure(result) ? result.failure.message : "accepted";
};

const roles = (...names: ReadonlyArray<string>) => names.map((name) => ({ name }));

describe("WhoAmIPackContent", () => {
  it("accepts a themed list with hints", () => {
    const pack = {
      theme: "Scientists",
      roles: [{ name: "Marie Curie", hint: "Two Nobel prizes" }, { name: "Isaac Newton" }],
    };
    expect(issueOf(pack)).toBe("accepted");
  });

  it("points at a role that repeats another, ignoring case", () => {
    const message = issueOf({ roles: roles("Batman", "Robin", "batman") });
    expect(message).toContain('"batman" is already in the pack');
    expect(message).toContain('["roles"][2]["name"]');
  });

  it("needs at least two roles and caps the list", () => {
    expect(issueOf({ roles: roles("Solo") })).not.toBe("accepted");
    const many = Array.from({ length: 121 }, (_, index) => `Role ${index}`);
    expect(issueOf({ roles: roles(...many) })).not.toBe("accepted");
  });

  it("refuses an empty or overlong name", () => {
    expect(issueOf({ roles: roles("  ", "Robin") })).not.toBe("accepted");
    expect(issueOf({ roles: roles("x".repeat(81), "Robin") })).not.toBe("accepted");
  });
});

describe("Who Am I packs", () => {
  it("deal a role to every seat when the pack is big enough", () => {
    const pack = Schema.decodeUnknownSync(WhoAmIPackContent)({ roles: roles("A", "B", "C") });
    const [deal] = WhoAmIContent.toConfigure(pack, {});
    const result = WhoAmI.transition(
      writing(),
      { actor: { _tag: "Player", playerId: "ana", role: "host" }, action: deal! },
      context(),
    );
    const state = Result.getOrThrow(result).state;
    expect(state._tag).toBe("Guessing");
    expect(new Set(state.cards.map((card) => card.secret._tag))).toEqual(new Set(["Written"]));
  });

  it("load into a writing round whatever the pack holds", async () => {
    const packs = Arbitrary.array(Arbitrary.schema(PackRole), { minLength: 2, maxLength: 40 }).pipe(
      Arbitrary.map((list) => decode({ roles: list })),
      Arbitrary.filter(Result.isSuccess),
      Arbitrary.map((result) => result.success),
    );
    const loads = configuresCleanly({
      content: WhoAmIContent,
      definition: WhoAmI,
      initial: writing(),
      context: context(),
      settings: {},
    });
    await assertProperty(packs, loads, { runs: 50 });
  });
});
