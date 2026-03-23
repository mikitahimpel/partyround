import { describe, test, expect } from "vitest";
import { capitalize } from "./string-utils";

describe("capitalize", () => {
  test("capitalizes first letter", () => {
    expect(capitalize("hello")).toBe("Hello");
  });

  test("handles single character", () => {
    expect(capitalize("a")).toBe("A");
  });

  test("handles already capitalized string", () => {
    expect(capitalize("Hello")).toBe("Hello");
  });

  test("handles empty string", () => {
    expect(capitalize("")).toBe("");
  });

  test("preserves rest of the string", () => {
    expect(capitalize("hELLO wORLD")).toBe("HELLO wORLD");
  });
});
