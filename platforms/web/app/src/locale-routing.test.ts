import { describe, expect, it } from "vitest";
import { extractLocaleFromRequest } from "$lib/paraglide/runtime";

const request = (path: string, locale?: string) =>
  new Request(new URL(path, "https://partyround.test"), {
    headers: locale ? { cookie: `PARAGLIDE_LOCALE=${locale}` } : undefined,
  });

// App links carry no /ru prefix, so a language chosen in the app must survive moving between
// its pages; public pages keep their language in the address for search engines.
describe("locale routing", () => {
  it.each(["/app/dashboard", "/app/library/new?game=quiz", "/join/ABC123", "/display", "/tv"])(
    "%s follows the chosen language in the cookie",
    (path) => {
      expect(extractLocaleFromRequest(request(path, "ru"))).toBe("ru");
      expect(extractLocaleFromRequest(request(path))).toBe("en");
    },
  );

  it("a /ru public address is Russian whatever the cookie says", () => {
    expect(extractLocaleFromRequest(request("/ru/who-am-i-game-online", "en"))).toBe("ru");
    expect(extractLocaleFromRequest(request("/who-am-i-game-online"))).toBe("en");
  });
});
