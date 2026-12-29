<script lang="ts">
  import { Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { loadPackAtom, packsAtom, roomAtom } from "@partyround/client-session";
  import type { Pack } from "@partyround/protocol-library";
  import type { Room } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import PackPicker from "./pack-picker.svelte";

  type Props = { room: Room };

  let { room }: Props = $props();

  const registry = getAtomRegistry();
  const packs = $derived(fromAtom(packsAtom(room.mode)));
  const loadPack = useAtomAction(loadPackAtom);

  let open = $state(false);

  // The room records the loaded pack, so reloading it names the pack in every lobby row.
  async function load(pack: Pack) {
    const exit = await loadPack.trigger({
      params: { code: room.code },
      payload: { packId: pack.id },
    });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    registry.refresh(roomAtom(room.code));
    open = false;
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Trigger>
    {#snippet child({ props })}
      <Button {...props} variant="outline">
        <span class="setup-trigger__long">{m.lobby_setup_change()}</span>
        <span class="setup-trigger__short">{m.lobby_setup_change_short()}</span>
      </Button>
    {/snippet}
  </Dialog.Trigger>
  <Dialog.Content size="md" closeLabel={m.lobby_setup_close()}>
    <Dialog.Header>
      <Dialog.Title>{m.lobby_setup_title()}</Dialog.Title>
      <Dialog.Description>{m.lobby_setup_description()}</Dialog.Description>
    </Dialog.Header>
    {#if open}
      <PackPicker
        gameId={room.mode}
        packs={packs.current}
        busy={loadPack.isRunning}
        onLoad={load}
        onRetry={() => registry.refresh(packsAtom(room.mode))}
      />
    {/if}
  </Dialog.Content>
</Dialog.Root>

<style>
  .setup-trigger__short {
    display: none;
  }

  @media (max-width: 479px) {
    .setup-trigger__long {
      display: none;
    }

    .setup-trigger__short {
      display: inline;
    }
  }
</style>
