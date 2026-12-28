import { Atom } from "effect/reactivity";
import { defaultAtomRegistry } from "@partyround/atom-svelte";

/** What the deployed API can do, as the web Worker reports it on every page load. */
export type Capabilities = {
  /** The API has an image model, so editors offer "Draw picture". */
  readonly imageGeneration: boolean;
};

export const capabilitiesAtom = Atom.make<Capabilities>({ imageGeneration: false }).pipe(
  Atom.keepAlive,
);

export const setCapabilities = (capabilities: Capabilities, registry = defaultAtomRegistry()) =>
  registry.set(capabilitiesAtom, capabilities);
