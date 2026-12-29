<script lang="ts">
  import { Option } from "effect";
  import { Exit } from "effect";
  import { getAtomRegistry, fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import { loadPackAtom, packsAtom, type RoomKey } from "@partyround/client-session";
  import { Section } from "@partyround/ui/section";
  import { toast } from "@partyround/ui/toast";
  import type { Pack } from "@partyround/protocol-library";
  import { currentGame, planProgress, type Room } from "@partyround/schema";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "../game-prop.svelte";
  import { gameLabel } from "../game-art";
  import PackPicker from "./pack-picker.svelte";
  import RoomHostBar from "./room-host-bar.svelte";

  type Props = { room: Room; roomKey: RoomKey; isHost: boolean };

  let { room, roomKey, isHost }: Props = $props();

  const registry = getAtomRegistry();
  const plan = $derived(room.plan ?? { _tag: "NoPlan" as const });
  const progress = $derived(Option.getOrNull(planProgress(room.plan)));
  const current = $derived(Option.getOrNull(currentGame(plan)));

  const packs = $derived(isHost ? fromAtom(packsAtom(room.mode)) : null);

  const loadPack = useAtomAction(loadPackAtom);

  async function load(pack: Pack) {
    const exit = await loadPack.trigger({
      params: { code: room.code },
      payload: { packId: pack.id },
    });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    toast.success(m.room_pack_loaded({ title: pack.title }));
  }
</script>

{#if progress || isHost}
  <Section
    title={progress ? m.room_plan_label() : m.room_pack_label()}
    level={2}
    class="host-tools"
  >
    {#if progress}
      <div class="host-tools__plan">
        {#if current}<GameProp gameId={current.gameId} size="sm" />{/if}
        <div class="host-tools__text">
          <span class="host-tools__eyebrow">
            {m.room_plan_progress({
              title: progress.title,
              position: progress.position,
              total: progress.total,
            })}
          </span>
          <span class="host-tools__title">
            {#if current}
              {gameLabel(current.gameId)} · {current.packTitle}
            {:else}
              {m.room_plan_finished()}
            {/if}
          </span>
        </div>
      </div>
    {/if}

    {#if isHost}
      <!-- Keyed by game: a night's switch brings another game's session and controls. -->
      {#key `${room.mode}:${roomKey.roomCode}`}
        <RoomHostBar {room} {roomKey} />
      {/key}
    {/if}

    {#if isHost && packs && plan._tag !== "Finished"}
      <PackPicker
        gameId={room.mode}
        packs={packs.current}
        busy={loadPack.isRunning}
        onLoad={load}
        onRetry={() => registry.refresh(packsAtom(room.mode))}
      />
    {/if}
  </Section>
{/if}

<style>
  :global(.host-tools) {
    margin-bottom: var(--space-4);
  }

  .host-tools__plan {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--space-3);
    align-items: center;
    min-block-size: var(--row-height);
  }

  .host-tools__text {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .host-tools__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }

  .host-tools__title {
    font-weight: var(--font-weight-medium);
  }
</style>
