import { Result, Schema } from "effect";
import { describe, expect, it } from "vitest";
import { WhoAmIContent, WhoAmIPackContent, WhoAmIPackInput } from "./content";
import { WhoAmI } from "./definition";
import type { WhoAmIState } from "./schema";
import { applyOk, HOST, PLAYERS, writing } from "./fixtures.test-support";

const PORTRAITS = [
  "0b5d6c1e-1d2a-4c3b-8f4e-5a6b7c8d9e0f",
  "1c6e7d2f-2e3b-4d4c-9a5f-6b7c8d9e0f1a",
  "2d7f8e3a-3f4c-4e5d-8b6a-7c8d9e0f1a2b",
];

const pack = {
  theme: "Scientists",
  roles: ["Marie Curie", "Isaac Newton", "Ada Lovelace"].map((name, index) => ({
    name,
    hint: `Hint for ${name}`,
    image: { imageId: PORTRAITS[index], alt: `Portrait of ${name}` },
  })),
};

const accepts = (schema: Schema.Codec<unknown, unknown>, input: unknown) =>
  Result.isSuccess(Schema.decodeUnknownResult(schema)(input));

const dealt = (): WhoAmIState => {
  const content = Schema.decodeUnknownSync(WhoAmIPackContent)(pack);
  const [deal] = WhoAmIContent.toConfigure(content, {});
  return applyOk(writing(), HOST, deal!);
};

const portraitIds = (value: unknown) =>
  PORTRAITS.filter((id) => JSON.stringify(value).includes(id));

const guessOwn = (state: WhoAmIState): WhoAmIState => {
  if (state._tag !== "Guessing") throw new Error("expected Guessing");
  const card = state.cards.find((candidate) => candidate.position === state.turn)!;
  if (card.secret._tag !== "Written") throw new Error("expected a written card");
  return applyOk(state, card.holder, { _tag: "Guess", guess: card.secret.name });
};

describe("Who Am I portraits in packs", () => {
  it("stores a portrait per role and takes a picture to draw only from an author", () => {
    expect(accepts(WhoAmIPackContent, pack)).toBe(true);
    const drawn = { roles: [{ name: "A", image: { generate: "A cat" } }, { name: "B" }] };
    expect(accepts(WhoAmIPackContent, drawn)).toBe(false);
    expect(accepts(WhoAmIPackInput, drawn)).toBe(true);
  });

  it("deals names with portraits and keeps the host's hints out of the room", () => {
    const state = dealt();
    expect(state._tag).toBe("Guessing");
    expect(portraitIds(state)).toHaveLength(PLAYERS.length);
    expect(JSON.stringify(state)).not.toContain("Hint for");
  });
});

describe("Who Am I portraits on screens", () => {
  it("never sends a guesser their own portrait, but shows everyone else's", () => {
    const state = dealt();
    for (const player of PLAYERS) {
      const view = WhoAmI.projectPlayer(state, player);
      const own = view.roles.find((role) => role.createdTo === player);
      const others = view.roles.filter((role) => role.createdTo !== player);
      expect(own?.image).toBeUndefined();
      expect(others.every((role) => role.image !== undefined)).toBe(true);
      const ownCard = state.cards.find((card) => card.holder === player)!;
      const ownId = ownCard.secret._tag === "Blank" ? "" : ownCard.secret.image?.imageId;
      expect(JSON.stringify(view)).not.toContain(ownId);
    }
  });

  it("puts no portrait on the TV until its role is guessed", () => {
    const state = dealt();
    expect(portraitIds(WhoAmI.projectDisplay(state))).toEqual([]);
    const afterOne = guessOwn(state);
    const view = WhoAmI.projectDisplay(afterOne);
    const guessed = view.roles.filter((role) => role.isGuessed);
    expect(guessed).toHaveLength(1);
    expect(guessed[0]?.image).toBeDefined();
    expect(view.roles.filter((role) => role.image !== undefined)).toHaveLength(1);
  });

  it("keeps the portrait on a guessed card for its holder", () => {
    const state = dealt();
    if (state._tag !== "Guessing") throw new Error("expected Guessing");
    const holder = state.cards.find((card) => card.position === state.turn)!.holder;
    const view = WhoAmI.projectPlayer(guessOwn(state), holder);
    expect(view.roles.find((role) => role.createdTo === holder)?.image).toBeDefined();
  });
});
