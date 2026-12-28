import { describe, expect, it } from "@effect/vitest";
import { Exit, Schema } from "effect";
import { PairingCodeInput } from "./display-pairing";

const decode = Schema.decodeUnknownExit(PairingCodeInput);

describe("PairingCodeInput", () => {
  it("accepts a code typed in lower case with spaces around it", () => {
    expect(decode("  k7m2qx ")).toEqual(Exit.succeed("K7M2QX"));
  });

  it("rejects codes with ambiguous characters or the wrong length", () => {
    for (const input of ["K7M2Q0", "K7M2Q", "K7M2QXA", "K7-2QX"]) {
      expect(Exit.isFailure(decode(input))).toBe(true);
    }
  });
});
