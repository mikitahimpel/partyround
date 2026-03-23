import { describe, test, expect } from "vitest";
import { hashQuestion } from "./quiz-generator";

describe("quiz-generator pure functions", () => {
  describe("hashQuestion", () => {
    test("returns a string", () => {
      expect(typeof hashQuestion("What is 2+2?")).toBe("string");
    });

    test("same input produces same hash", () => {
      const a = hashQuestion("What is the capital of France?");
      const b = hashQuestion("What is the capital of France?");
      expect(a).toBe(b);
    });

    test("different inputs produce different hashes", () => {
      const a = hashQuestion("What is the capital of France?");
      const b = hashQuestion("What is the capital of Germany?");
      expect(a).not.toBe(b);
    });

    test("empty string produces a hash", () => {
      const result = hashQuestion("");
      expect(typeof result).toBe("string");
      expect(result).toBe("0");
    });

    test("hash is base-36 encoded", () => {
      const result = hashQuestion("Test question");
      expect(/^[0-9a-z]+$/.test(result)).toBe(true);
    });
  });
});
