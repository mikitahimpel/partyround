<script lang="ts">
  import { Exit } from "effect";
  import { fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import {
    chooseDisplayRoomAtom,
    confirmDisplayLinkAtom,
    DISPLAYS_KEY,
    type DisplayCredentials,
    displayPairingAtom,
    LINKED_DISPLAYS_KEY,
    pairDisplayAtom,
    startDisplayLinkAtom,
  } from "@partyround/client-session";

  type Props = {
    /** The room the host opened this tab from; the tab shares the host's login. */
    roomCode: string;
    /** Called once paired, so a later revoke shows a code instead of pairing again. */
    onPaired: () => void;
  };
  let { roomCode, onPaired }: Props = $props();

  const pairing = fromAtom(displayPairingAtom);
  const startLink = useAtomAction(startDisplayLinkAtom);
  const confirmLink = useAtomAction(confirmDisplayLinkAtom);
  const chooseRoom = useAtomAction(chooseDisplayRoomAtom);
  const pair = useAtomAction(pairDisplayAtom);
  // Each code is offered once: a refusal (not the host, signed out) leaves it on screen to type.
  let offered: string | null = null;

  // Signed in as the room's host, the tab links itself to their account like a signed-in Apple
  // TV: it follows their rooms, and the host can steer the room from it with the keyboard.
  const linkToHost = async (display: DisplayCredentials) => {
    const link = await startLink.trigger(display);
    if (Exit.isFailure(link)) return false;
    const confirmed = await confirmLink.trigger({
      payload: { code: link.value.code },
      reactivityKeys: [LINKED_DISPLAYS_KEY],
    });
    if (Exit.isFailure(confirmed)) return false;
    const chosen = await chooseRoom.trigger({ display, roomCode });
    return Exit.isSuccess(chosen);
  };

  // A guest account cannot hold a TV, so a guest's tab only shows the room.
  const pairByCode = async (code: string) => {
    const exit = await pair.trigger({
      params: { code: roomCode },
      payload: { pairingCode: code },
      reactivityKeys: [DISPLAYS_KEY],
    });
    return Exit.isSuccess(exit);
  };

  const pairWith = async (display: DisplayCredentials, code: string) => {
    offered = code;
    const paired = (await linkToHost(display)) || (await pairByCode(code));
    if (paired) {
      onPaired();
    }
  };

  $effect(() => {
    const current = pairing.current;
    if (current._tag === "Unpaired" && current.code !== offered) {
      void pairWith(current.display, current.code);
    }
  });
</script>
