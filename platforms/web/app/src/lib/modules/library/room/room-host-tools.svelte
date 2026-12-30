<script lang="ts">
  import { Option } from "effect";
  import type { RoomKey } from "@partyround/client-session";
  import { Section } from "@partyround/ui/section";
  import { currentGame, planProgress, type Room } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "../game-prop.svelte";
  import { gameLabel } from "../game-art";
  import RoomHostBar from "./room-host-bar.svelte";

  type Props = { room: Room; roomKey: RoomKey; isHost: boolean };

  let { room, roomKey, isHost }: Props = $props();

  const plan = $derived(room.plan ?? { _tag: "NoPlan" as const });
  const progress = $derived(Option.getOrNull(planProgress(room.plan)));
  const current = $derived(Option.getOrNull(currentGame(plan)));
</script>

<!-- A game night's progress, and the host's controls, above the game. A single pack is chosen
     in the lobby. -->
{#if progress}
  <Section title={m.room_plan_label()} level={2} class="host-tools">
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
    {#if isHost}{@render hostBar()}{/if}
  </Section>
{:else if isHost}
  <!-- A single game's End game and Resume, with no card of their own. -->
  <div class="host-tools__solo">{@render hostBar()}</div>
{/if}

{#snippet hostBar()}
  <!-- Keyed by game: a night's switch brings another game's session and controls. -->
  {#key `${room.mode}:${roomKey.roomCode}`}
    <RoomHostBar {room} {roomKey} />
  {/key}
{/snippet}

<style>
  :global(.host-tools) {
    margin-bottom: var(--space-4);
  }

  .host-tools__solo:has(> :global(*)) {
    margin-bottom: var(--space-4);
  }

  .host-tools__plan {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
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
