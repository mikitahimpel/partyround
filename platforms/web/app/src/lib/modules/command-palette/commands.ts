import { Data } from "effect";
import type { Component } from "svelte";
import Gamepad from "@lucide/svelte/icons/gamepad-2";
import Grid from "@lucide/svelte/icons/grid-3x3";
import Hash from "@lucide/svelte/icons/hash";
import House from "@lucide/svelte/icons/house";
import LayoutGrid from "@lucide/svelte/icons/layout-grid";
import Monitor from "@lucide/svelte/icons/monitor";
import Moon from "@lucide/svelte/icons/moon";
import Plus from "@lucide/svelte/icons/plus";
import Sparkles from "@lucide/svelte/icons/sparkles";
import Sun from "@lucide/svelte/icons/sun";
import type { GameModeId } from "@partyround/schema";
import { gameCatalog } from "$lib/modules/game-catalog";
import * as m from "$lib/paraglide/messages";
import { ThemePreference } from "$lib/modules/theme";

export type PaletteAction = Data.TaggedEnum<{
  Navigate: { readonly href: string };
  StartJoining: {};
  ChooseTheme: { readonly preference: ThemePreference };
}>;

export const PaletteAction = Data.taggedEnum<PaletteAction>();

export type PaletteCommand = {
  readonly id: string;
  readonly label: string;
  readonly keywords: ReadonlyArray<string>;
  readonly icon: Component;
  readonly action: PaletteAction;
};

export type PaletteSection = {
  readonly heading: string;
  readonly commands: ReadonlyArray<PaletteCommand>;
};

const CREATE_ROOM_PATH = "/app/room/create";

function roomCommands(): ReadonlyArray<PaletteCommand> {
  return [
    {
      id: "create-room",
      label: m.command_palette_create_room(),
      keywords: ["new", "host"],
      icon: Plus,
      action: PaletteAction.Navigate({ href: CREATE_ROOM_PATH }),
    },
    {
      id: "join-room",
      label: m.command_palette_join_room(),
      keywords: ["code", "enter"],
      icon: Hash,
      action: PaletteAction.StartJoining(),
    },
  ];
}

interface GameCommandLook {
  readonly icon: Component;
  readonly keywords: ReadonlyArray<string>;
}

// Each game's icon and search words; which games are listed comes from the catalog.
const GAME_COMMANDS: { readonly [Id in GameModeId]: GameCommandLook } = {
  "who-am-i": { icon: Sparkles, keywords: ["who am i", "guess"] },
  quiz: { icon: Gamepad, keywords: ["trivia"] },
  board: { icon: Grid, keywords: ["board", "category", "buzzer"] },
};

const NEW_GAME_PREFIX = "new-";

export const gameCommandId = (gameId: GameModeId) => `${NEW_GAME_PREFIX}${gameId}`;

function gameCommands(): ReadonlyArray<PaletteCommand> {
  return gameCatalog.map((game) => ({
    id: gameCommandId(game.id),
    label: m.command_palette_new_game({ game: game.name() }),
    keywords: ["game", "switch", ...GAME_COMMANDS[game.id].keywords],
    icon: GAME_COMMANDS[game.id].icon,
    action: PaletteAction.Navigate({ href: `${CREATE_ROOM_PATH}?mode=${game.id}` }),
  }));
}

function navigationCommands(): ReadonlyArray<PaletteCommand> {
  return [
    {
      id: "dashboard",
      label: m.command_palette_dashboard(),
      keywords: ["rooms"],
      icon: LayoutGrid,
      action: PaletteAction.Navigate({ href: "/app/dashboard" }),
    },
    {
      id: "home",
      label: m.command_palette_home(),
      keywords: ["landing"],
      icon: House,
      action: PaletteAction.Navigate({ href: "/" }),
    },
  ];
}

function themeCommands(): ReadonlyArray<PaletteCommand> {
  return [
    {
      id: "theme-system",
      label: m.command_palette_theme_system(),
      keywords: ["appearance", "auto"],
      icon: Monitor,
      action: PaletteAction.ChooseTheme({ preference: ThemePreference.System() }),
    },
    {
      id: "theme-light",
      label: m.command_palette_theme_light(),
      keywords: ["appearance", "day"],
      icon: Sun,
      action: PaletteAction.ChooseTheme({ preference: ThemePreference.Light() }),
    },
    {
      id: "theme-dark",
      label: m.command_palette_theme_dark(),
      keywords: ["appearance", "night"],
      icon: Moon,
      action: PaletteAction.ChooseTheme({ preference: ThemePreference.Dark() }),
    },
  ];
}

// Commands that need an account: a guest can join and play, not create rooms or keep a list.
const ACCOUNT_ONLY = new Set(["create-room", "dashboard"]);

const needsAccount = (id: string) => ACCOUNT_ONLY.has(id) || id.startsWith(NEW_GAME_PREFIX);

export function paletteSections(
  { guest }: { readonly guest: boolean } = { guest: false },
): ReadonlyArray<PaletteSection> {
  const sections = [
    { heading: m.command_palette_group_rooms(), commands: roomCommands() },
    { heading: m.command_palette_group_games(), commands: gameCommands() },
    { heading: m.command_palette_group_navigate(), commands: navigationCommands() },
    { heading: m.command_palette_group_theme(), commands: themeCommands() },
  ];
  if (!guest) return sections;
  return sections
    .map((section) => ({
      ...section,
      commands: section.commands.filter((command) => !needsAccount(command.id)),
    }))
    .filter((section) => section.commands.length > 0);
}
