<script lang="ts">
  import { untrack } from "svelte";
  import { Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    nextGameAtom,
    previousGameAtom,
    roomAtom,
    anyRoomSession,
    type RoomKey,
  } from "@partyround/client-session";
  import { hostControlsFor, pressOf } from "@partyround/client-display";
  import type { HostControl, NightMove, RoomCommand } from "@partyround/game-sdk";
  import type { Room } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { barControls, confirmText, runHostStep } from "./host-bar";

  type Props = { room: Room; roomKey: RoomKey };

  let { room, roomKey }: Props = $props();

  // The page remounts the bar for another room or game, so both are fixed for its life.
  const key = untrack(() => roomKey);
  const sessions = untrack(() => anyRoomSession(room.mode));
  const registry = getAtomRegistry();
  const live = fromAtom(sessions.liveRoom(key), registry);
  const roomAction = useAtomAction(sessions.sendRoom(key), registry);
  const gameAction = useAtomAction(sessions.sendGame(key), registry);
  const nextGame = useAtomAction(nextGameAtom);
  const previousGame = useAtomAction(previousGameAtom);

  const locale = getLocale();
  const controls = $derived(
    live.current === null ? [] : barControls(hostControlsFor(room.mode, live.current, room.plan)),
  );
  let busy = $state(false);

  function failed(cause: Parameters<typeof causeMessage>[0]) {
    toast.error(causeMessage(cause, m.room_action_failed()));
    return false;
  }

  async function sendRoom(command: RoomCommand) {
    const exit = await roomAction.trigger(command);
    return Exit.isFailure(exit) ? failed(exit.cause) : true;
  }

  async function sendGame(action: unknown) {
    const exit = await gameAction.trigger(action);
    return Exit.isFailure(exit) ? failed(exit.cause) : true;
  }

  async function moveNight(move: NightMove) {
    const mutation = move === "Previous" ? previousGame : nextGame;
    const exit = await mutation.trigger({ params: { code: room.code } });
    if (Exit.isFailure(exit)) return failed(exit.cause);
    registry.refresh(roomAtom(room.code));
    return true;
  }

  async function press(control: HostControl<unknown>) {
    const pressed = pressOf(control);
    if (pressed._tag === "Explain") {
      toast(pressed.message[locale]);
      return;
    }
    if (pressed._tag === "Confirm" && !window.confirm(confirmText(pressed.confirm, locale))) return;
    busy = true;
    await runHostStep(pressed.step, { room: sendRoom, game: sendGame, night: moveNight });
    busy = false;
  }
</script>

{#if controls.length > 0}
  <div class="host-bar" role="group" aria-label={m.room_host_controls_label()}>
    {#each controls as control (control.id)}
      <Button
        variant={control.emphasis === "primary" ? "default" : "outline"}
        disabled={busy}
        onclick={() => press(control)}
      >
        {control.label[locale]}
      </Button>
    {/each}
  </div>
{/if}

<style>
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
