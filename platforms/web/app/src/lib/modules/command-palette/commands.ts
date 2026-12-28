import { Data } from "effect";
import type { Component } from "svelte";
import Gamepad from "@lucide/svelte/icons/gamepad-2";
import Hash from "@lucide/svelte/icons/hash";
import House from "@lucide/svelte/icons/house";
import LayoutGrid from "@lucide/svelte/icons/layout-grid";
import Monitor from "@lucide/svelte/icons/monitor";
import Moon from "@lucide/svelte/icons/moon";
import Plus from "@lucide/svelte/icons/plus";
import Sparkles from "@lucide/svelte/icons/sparkles";
import Sun from "@lucide/svelte/icons/sun";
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

function gameCommands(): ReadonlyArray<PaletteCommand> {
  return [
    {
      id: "new-who-am-i",
      label: m.command_palette_new_game({ game: m.room_layout_mode_whoami() }),
      keywords: ["game", "switch", "who am i"],
      icon: Sparkles,
      action: PaletteAction.Navigate({ href: `${CREATE_ROOM_PATH}?mode=who-am-i` }),
    },
    {
      id: "new-quiz",
      label: m.command_palette_new_game({ game: m.room_layout_mode_quiz() }),
      keywords: ["game", "switch", "trivia"],
      icon: Gamepad,
      action: PaletteAction.Navigate({ href: `${CREATE_ROOM_PATH}?mode=quiz` }),
    },
  ];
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
const ACCOUNT_ONLY = new Set(["create-room", "new-who-am-i", "new-quiz", "dashboard"]);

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
      commands: section.commands.filter((command) => !ACCOUNT_ONLY.has(command.id)),
    }))
    .filter((section) => section.commands.length > 0);
}
