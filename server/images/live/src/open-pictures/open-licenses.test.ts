import { describe, expect, it } from "@effect/vitest";
import { commonsLicense, openverseLicense } from "./open-licenses";
import { makeCredit, plainText } from "./open-http";

describe("commonsLicense", () => {
  it("accepts CC0, public domain, CC BY and CC BY-SA in any version or port", () => {
    expect(commonsLicense("cc0")).toBe("CC0");
    expect(commonsLicense("pd")).toBe("Public domain");
    expect(commonsLicense("cc-by-2.0")).toBe("CC BY 2.0");
    expect(commonsLicense("cc-by-sa-4.0")).toBe("CC BY-SA 4.0");
    expect(commonsLicense("cc-by-sa-3.0-de")).toBe("CC BY-SA 3.0");
  });

  it("refuses non-commercial, no-derivatives, fair use and unknown licences", () => {
    for (const code of [
      "cc-by-nc-2.0",
      "cc-by-nd-4.0",
      "cc-by-nc-sa-3.0",
      "fair use",
      "gfdl",
      "",
    ]) {
      expect(commonsLicense(code)).toBeUndefined();
    }
  });
});

describe("openverseLicense", () => {
  it("labels the accepted families and refuses the rest", () => {
    expect(openverseLicense("cc0", "1.0")).toBe("CC0");
    expect(openverseLicense("pdm", undefined)).toBe("Public domain");
    expect(openverseLicense("by", "4.0")).toBe("CC BY 4.0");
    expect(openverseLicense("by-sa", "2.5")).toBe("CC BY-SA 2.5");
    expect(openverseLicense("by-nc", "4.0")).toBeUndefined();
    expect(openverseLicense("by", undefined)).toBeUndefined();
  });
});

describe("makeCredit", () => {
  it("turns a Commons author link into a plain name", () => {
    expect(plainText('<a href="//commons.wikimedia.org/wiki/User:Ann">Ann &amp; Bo</a>')).toBe(
      "Ann & Bo",
    );
  });

  it("requires an author for CC BY but not for public domain", () => {
    const page = "https://commons.wikimedia.org/wiki/File:Fox.jpg";
    expect(makeCredit(undefined, "CC BY 4.0", page)).toBeUndefined();
    expect(makeCredit(" ", "CC BY-SA 4.0", page)).toBeUndefined();
    expect(makeCredit(undefined, "Public domain", page)).toEqual({
      license: "Public domain",
      sourceUrl: page,
    });
    expect(makeCredit("Ann", "CC BY 4.0", "http://example.com/x")).toBeUndefined();
  });
});
