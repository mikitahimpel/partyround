<script lang="ts">
  import { Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    forgetStoredDisplay,
    selfLinkDisplayAtom,
    selfPairStep,
  } from "@partyround/client-display";
  import {
    displayPairingAtom,
    forgetDisplayAtom,
    type PairingState,
  } from "@partyround/client-session";
  import { browserStore } from "../display-storage";

  type Props = {
    /** The room the host opened this tab from; the tab shares the host's login. */
    roomCode: string;
    /** Called once linked or paired, so a later revoke shows a code instead of pairing again. */
    onPaired: () => void;
  };
  let { roomCode, onPaired }: Props = $props();

  const registry = getAtomRegistry();
  const pairing = fromAtom(displayPairingAtom);
  const selfLink = useAtomAction(selfLinkDisplayAtom);
  // Each code or link is tried once: a refusal leaves the code on screen to type.
  let tried: string | null = null;
  // A code pairing with an earlier room is dropped once; the display then registers anew.
  let forgotten = false;

  const settle = async (key: string, current: PairingState) => {
    tried = key;
    const exit = await selfLink.trigger({ roomCode, pairing: current });
    if (Exit.isSuccess(exit) && (exit.value._tag === "Linked" || exit.value._tag === "Paired")) {
      onPaired();
    }
  };

  const forgetEarlierRoom = () => {
    forgotten = true;
    forgetStoredDisplay(browserStore);
    registry.set(forgetDisplayAtom, undefined);
  };

  $effect(() => {
    const step = selfPairStep(pairing.current, roomCode, tried);
    if (step._tag === "Settle") void settle(step.key, step.pairing);
    if (step._tag === "Forget" && !forgotten) forgetEarlierRoom();
    if (step._tag === "Done") onPaired();
  });
</script>
