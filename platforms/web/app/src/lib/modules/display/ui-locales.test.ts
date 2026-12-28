import { describe, expect, it } from "vitest";
import { uiLocales } from "@partyround/schema";

import { locales } from "$lib/paraglide/runtime";

// The big screens (here and on the Apple TV) speak `UiLocale`; the web's messages set the list.
describe("interface languages", () => {
  it("are exactly the languages the web app has messages for", () => {
    expect([...uiLocales].sort()).toEqual([...locales].sort());
  });
});
