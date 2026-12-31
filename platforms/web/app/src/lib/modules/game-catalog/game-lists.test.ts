import { afterEach, describe, expect, test } from "vitest";
import { gameIds, gamePages } from "@partyround/games";
import { publicGameLinks } from "$lib/components/layout";
import { paletteSections } from "$lib/modules/command-palette";
import { quickCreateModes } from "$lib/modules/dashboard";
import { landingGames, sitemapRoutes } from "$lib/modules/landing";
import { ALL_GAMES, libraryFilterOptions, libraryStarters } from "$lib/modules/library";
import { createModes } from "$lib/modules/room";
import { getLocale, overwriteGetLocale, type Locale } from "$lib/paraglide/runtime";
import { gameCatalog } from ".";

// Every place that lists games reads `gameCatalog`, which reads the registry. These checks keep
// it that way: each list names exactly the registered games, in the registry's order, in both
// languages, and none of them still offers a retired game.

const LOCALES: ReadonlyArray<Locale> = ["en", "ru"];
const RETIRED = /signal|сигнал/i;
const NEW_GAME_PREFIX = "new-";

const defaultGetLocale = getLocale;

afterEach(() => {
  overwriteGetLocale(defaultGetLocale);
});

const listsIn = (locale: Locale) => {
  overwriteGetLocale(() => locale);
  const pages = new Set(gameIds.map((id) => gamePages[id]));
  const paletteGames = paletteSections()
    .flatMap((section) => section.commands)
    .filter((command) => command.id.startsWith(NEW_GAME_PREFIX));
  return {
    "quick create": quickCreateModes().map((mode) => ({ id: mode.value, label: mode.label })),
    "create room tiles": createModes().map((mode) => ({ id: mode.id, label: mode.title })),
    "⌘K create room": paletteGames.map((command) => ({
      id: command.id.slice(NEW_GAME_PREFIX.length),
      label: command.label,
    })),
    "library filter": libraryFilterOptions()
      .filter((option) => option.value !== ALL_GAMES)
      .map((option) => ({ id: option.value, label: option.label })),
    "library starters": libraryStarters().map((starter) => ({
      id: starter.id,
      label: starter.label,
    })),
    "public nav and footer": publicGameLinks().map((link) => ({ id: link.id, label: link.label })),
    "landing mode cards": landingGames().map((game) => ({ id: game.id, label: game.title })),
    sitemap: sitemapRoutes()
      .filter((route) => pages.has(route.path))
      .map((route) => ({
        id: gameIds.find((id) => gamePages[id] === route.path),
        label: route.path,
      })),
  };
};

describe.each(LOCALES)("game lists in %s", (locale) => {
  test("the catalog is the registry", () => {
    expect(gameCatalog.map((game) => game.id)).toEqual(gameIds);
    expect(gameIds).toEqual(["who-am-i", "quiz", "board"]);
    overwriteGetLocale(() => locale);
    const names = gameCatalog.map((game) => game.name());
    expect(names).toEqual(
      locale === "ru" ? ["Кто\u00a0я", "Викторина", "Табло"] : ["Who Am I", "Quiz", "Board"],
    );
  });

  test.each(Object.keys(listsIn(locale)))("%s lists the registry's games", (name) => {
    const list = listsIn(locale)[name as keyof ReturnType<typeof listsIn>];
    expect(list.map((entry) => entry.id)).toEqual(gameIds);
    for (const entry of list) {
      expect(entry.label).not.toBe("");
      expect(entry.label).not.toMatch(RETIRED);
    }
  });

  test("links go to each game's own page", () => {
    overwriteGetLocale(() => locale);
    expect(publicGameLinks().map((link) => link.href)).toEqual(gameIds.map((id) => gamePages[id]));
    expect(landingGames().map((game) => game.listing.path)).toEqual(
      gameIds.map((id) => gamePages[id]),
    );
  });
});
