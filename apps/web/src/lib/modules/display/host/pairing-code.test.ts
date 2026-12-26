import { describe, expect, it } from "vitest";
import { validPairingCode } from "./pairing-code";

describe("validPairingCode", () => {
  it("accepts a code typed with spaces or in lower case", () => {
    expect(validPairingCode(" abc 234 ")).toBe("ABC234");
  });

  it("refuses codes of the wrong length or with look-alike characters", () => {
    expect(validPairingCode("ABC23")).toBeNull();
    expect(validPairingCode("ABC10O")).toBeNull();
  });
});
