<script lang="ts">
  import { Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { forgetStoredDisplay, selfPairStep } from "@partyround/client-display";
  import {
    DISPLAYS_KEY,
    displayPairingAtom,
    forgetDisplayAtom,
    pairDisplayAtom,
  } from "@partyround/client-session";
  import { browserStore } from "../display-storage";

  type Props = {
    /** The room the host opened this tab from; the tab shares the host's login. */
    roomCode: string;
    /** Called once paired, so a later revoke shows a code instead of pairing again. */
    onPaired: () => void;
  };
  let { roomCode, onPaired }: Props = $props();

  const registry = getAtomRegistry();
  const pairing = fromAtom(displayPairingAtom);
  const pair = useAtomAction(pairDisplayAtom);
  // Each code is offered once: a refusal (not the host, signed out) leaves it on screen to type.
  let offered: string | null = null;
  // An earlier room is dropped once; the display then registers anew and offers its code.
  let forgotten = false;

  const pairWith = async (code: string) => {
    offered = code;
    const exit = await pair.trigger({
      params: { code: roomCode },
      payload: { pairingCode: code },
      reactivityKeys: [DISPLAYS_KEY],
    });
    if (Exit.isSuccess(exit)) {
      onPaired();
    }
  };

  const forgetEarlierRoom = () => {
    forgotten = true;
    forgetStoredDisplay(browserStore);
    registry.set(forgetDisplayAtom, undefined);
  };

  $effect(() => {
    const step = selfPairStep(pairing.current, roomCode, offered);
    if (step._tag === "Offer") void pairWith(step.code);
    if (step._tag === "Forget" && !forgotten) forgetEarlierRoom();
    if (step._tag === "Done") onPaired();
  });
</script>
