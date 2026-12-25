import { Data } from "effect";
import type { Component } from "svelte";
import Gamepad from "@lucide/svelte/icons/gamepad-2";
import Hash from "@lucide/svelte/icons/hash";
import House from "@lucide/svelte/icons/house";
import LayoutGrid from "@lucide/svelte/icons/layout-grid";
import Plus from "@lucide/svelte/icons/plus";
import Sparkles from "@lucide/svelte/icons/sparkles";
import * as m from "$lib/paraglide/messages";

export type PaletteAction = Data.TaggedEnum<{
  Navigate: { readonly href: string };
  StartJoining: {};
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

export function paletteSections(): ReadonlyArray<PaletteSection> {
  return [
    { heading: m.command_palette_group_rooms(), commands: roomCommands() },
    { heading: m.command_palette_group_games(), commands: gameCommands() },
    { heading: m.command_palette_group_navigate(), commands: navigationCommands() },
  ];
}
