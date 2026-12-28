<script lang="ts">
  import { Exit } from "effect";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import { DISPLAYS_KEY, displayPairingAtom, pairDisplayAtom } from "@partyround/client-session";

  type Props = {
    /** The room the host opened this tab from; the tab shares the host's login. */
    roomCode: string;
    /** Called once paired, so a later revoke shows a code instead of pairing again. */
    onPaired: () => void;
  };
  let { roomCode, onPaired }: Props = $props();

  const pairing = fromAtom(displayPairingAtom);
  const pair = useAtomAction(pairDisplayAtom);
  // Each code is offered once: a refusal (not the host, signed out) leaves it on screen to type.
  let offered: string | null = null;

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

  $effect(() => {
    const current = pairing.current;
    if (current._tag === "Unpaired" && current.code !== offered) {
      void pairWith(current.code);
    }
  });
</script>
