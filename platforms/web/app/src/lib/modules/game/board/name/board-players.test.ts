import { MAX_CONTESTANTS, MIN_CONTESTANTS } from "@partyround/game-board";
import { describe, expect, it } from "vitest";
import * as m from "$lib/paraglide/messages";
import en from "../../../../../../messages/en.json";
import ru from "../../../../../../messages/ru.json";
import { boardPlayers } from "./board-players";

// Every line that says how many play Board: the create page, the room header, the dashboard,
// the landing card and the game's own page with its SEO line and FAQ.
const COUNTED = [
  "dashboard_quick_mode_board_meta",
  "landing_board_seo_description",
  "landing_board_kicker",
  "landing_board_faq_a1",
  "landing_home_modes_board_players",
] as const;

const LOCALES = [
  ["en", en],
  ["ru", ru],
] as const;

const range = `${MIN_CONTESTANTS}–${MAX_CONTESTANTS}`;

describe("Board's player counts", () => {
  it("are the game's contestants", () => {
    expect(boardPlayers).toEqual({ min: MIN_CONTESTANTS, max: MAX_CONTESTANTS });
  });

  it.each(LOCALES)("in %s come from the game, never typed into the copy", (_locale, messages) => {
    for (const key of COUNTED) {
      expect(messages[key]).toContain("{min}–{max}");
    }
  });

  it.each(LOCALES)("in %s always add the host", (locale) => {
    const host = locale === "en" ? /host/i : /ведущ/i;
    for (const key of COUNTED) {
      const line = m[key]({ ...boardPlayers, name: "Board" }, { locale });
      expect(line).toContain(range);
      expect(line).toMatch(host);
    }
    const caption = m.room_create_section_seats_caption_host(boardPlayers, { locale });
    expect(caption).toMatch(host);
    const header = m.room_layout_players_max_host({ count: MAX_CONTESTANTS }, { locale });
    expect(header).toContain(String(MAX_CONTESTANTS));
    expect(header).toMatch(host);
  });
});
