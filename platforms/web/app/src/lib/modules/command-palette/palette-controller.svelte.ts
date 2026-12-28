import { getContext, setContext } from "svelte";
import { PaletteState, transition, type PaletteEvent } from "./palette-machine";

const PALETTE_CTX = Symbol("command-palette");

export type PaletteController = {
  readonly state: () => PaletteState;
  readonly dispatch: (event: PaletteEvent) => void;
};

export function createPaletteController(): PaletteController {
  let paletteState = $state<PaletteState>(PaletteState.Closed());
  return {
    state: () => paletteState,
    dispatch: (event) => {
      paletteState = transition(paletteState, event);
    },
  };
}

export function setPaletteController(controller: PaletteController) {
  setContext(PALETTE_CTX, controller);
}

export function getPaletteController(): PaletteController {
  return getContext<PaletteController>(PALETTE_CTX);
}
