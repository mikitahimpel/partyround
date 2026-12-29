import { Schema } from "effect";
import { describe, expect, it } from "vitest";
import { RoundInput } from "./library-tool-schemas";

const decode = Schema.decodeUnknownSync(RoundInput);
const PACK_ID = "2f48850e-28fd-49e2-a670-26c92c8bfbc1";

describe("game night rounds over MCP", () => {
  it("takes a quiz round played as a topic grid", () => {
    const round = decode({ gameId: "quiz", packId: PACK_ID, settings: { topicGrid: true } });
    expect(round).toEqual({ gameId: "quiz", packId: PACK_ID, settings: { topicGrid: true } });
  });

  it("keeps a quiz round without settings a plain quiz", () => {
    expect(decode({ gameId: "quiz", packId: PACK_ID })).toEqual({
      gameId: "quiz",
      packId: PACK_ID,
    });
  });

  it("refuses a topic-grid setting that is not a yes or no", () => {
    const round = { gameId: "quiz", packId: PACK_ID, settings: { topicGrid: "yes" } };
    expect(() => decode(round)).toThrow();
  });
});
