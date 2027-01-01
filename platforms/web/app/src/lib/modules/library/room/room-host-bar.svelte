<script lang="ts">
  import { untrack } from "svelte";
  import { Effect, Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    anyRoomSession,
    hostPressAtom,
    type HostDialogShape,
    type RoomKey,
  } from "@partyround/client-session";
  import { hostControlsFor } from "@partyround/client-display";
  import type { HostControl } from "@partyround/game-sdk";
  import type { Room } from "@partyround/schema";
  import { Ellipsis } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
  } from "@partyround/ui/menu";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { ConfirmDialog, ConfirmPrompt } from "$lib/components/confirm-dialog";
  import { barControls } from "./host-bar";

  type Props = {
    room: Room;
    roomKey: RoomKey;
    /** `bar`: the main step, a button by the game. `menu`: the quiet ones, in the header's "…". */
    /** `bar`: the main steps on the page; `menu`: the quieter ones behind ⋯; `sheet`: the quieter
        ones as buttons in the room's sheet. */
    placement?: "bar" | "menu" | "sheet";
  };

  let { room, roomKey, placement = "bar" }: Props = $props();

  // The page remounts the bar for another room or game, so both are fixed for its life.
  const key = untrack(() => roomKey);
  const sessions = untrack(() => anyRoomSession(room.mode));
  const registry = getAtomRegistry();
  const live = fromAtom(sessions.liveRoom(key), registry);
  const hostPress = useAtomAction(hostPressAtom, registry);

  const locale = getLocale();
  const allControls = $derived(
    live.current === null ? [] : barControls(hostControlsFor(room.mode, live.current, room.plan)),
  );
  const controls = $derived(
    allControls.filter((control) => (control.emphasis === "primary") === (placement === "bar")),
  );
  let busy = $state(false);

  // The app's confirmation, Cancel included, and a toast for a step that waits or was refused.
  const prompt = new ConfirmPrompt();
  const dialog: HostDialogShape = {
    confirm: (confirm) =>
      Effect.promise(() =>
        prompt.ask({
          title: confirm.title[locale],
          message: confirm.message[locale],
          action: confirm.action[locale],
        }),
      ),
    tell: (_title, message) => Effect.sync(() => void toast(message[locale])),
  };

  async function press(control: HostControl<unknown>) {
    busy = true;
    const exit = await hostPress.trigger({
      mode: room.mode,
      key,
      roomCode: room.code,
      control,
      dialog,
    });
    busy = false;
    if (Exit.isFailure(exit)) toast.error(causeMessage(exit.cause, m.room_action_failed()));
  }
</script>

{#if controls.length > 0 && placement === "menu"}
  <DropdownMenu>
    <DropdownMenuTrigger>
      {#snippet child({ props })}
        <Button
          {...props}
          variant="secondary"
          size="chrome"
          class="host-menu__trigger"
          aria-label={m.room_host_controls_label()}
          disabled={busy}
        >
          <Ellipsis aria-hidden="true" />
        </Button>
      {/snippet}
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {#each controls as control (control.id)}
        <DropdownMenuItem onSelect={() => press(control)}>
          {control.label[locale]}
        </DropdownMenuItem>
      {/each}
    </DropdownMenuContent>
  </DropdownMenu>
{:else if controls.length > 0}
  <div class="host-bar" role="group" aria-label={m.room_host_controls_label()}>
    {#each controls as control (control.id)}
      <Button disabled={busy} onclick={() => press(control)}>
        {control.label[locale]}
      </Button>
    {/each}
  </div>
{/if}

<ConfirmDialog {prompt} />

<style>
  /* The menu's trigger is a square capsule, as tall as the header's other controls. */
  :global(.host-menu__trigger) {
    width: var(--chrome-control-height);
    padding: 0;
  }

  .host-bar {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  @media (max-width: 40rem) {
    .host-bar > :global(*) {
      flex: 1 1 auto;
    }
  }
</style>
