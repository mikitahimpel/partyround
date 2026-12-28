<script lang="ts">
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { Exit } from "effect";
  import { getAtomRegistry, fromAtom, useAtomAction } from "@partyround/atom-svelte";
  import {
    loadPackAtom,
    nextGameAtom,
    packsAtom,
    roomAtom,
  } from "@partyround/client-session";
  import { Button } from "@partyround/ui/button";
  import { toast } from "@partyround/ui/toast";
  import { currentGame, planProgress, upcomingGame, type Room } from "@partyround/schema";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "../game-prop.svelte";
  import { gameLabel } from "../game-art";

  type Props = { room: Room; isHost: boolean };

  let { room, isHost }: Props = $props();

  const registry = getAtomRegistry();
  const plan = $derived(room.plan ?? { _tag: "NoPlan" as const });
  const progress = $derived(Option.getOrNull(planProgress(room.plan)));
  const current = $derived(Option.getOrNull(currentGame(plan)));
  const upcoming = $derived(Option.getOrNull(upcomingGame(plan)));

  const packs = $derived(isHost ? fromAtom(packsAtom(room.mode)) : null);
  const choices = $derived(
    packs && AsyncResult.isSuccess(packs.current) ? packs.current.value : [],
  );

  const nextGame = useAtomAction(nextGameAtom);
  const loadPack = useAtomAction(loadPackAtom);

  let chosen = $state("");

  async function advance() {
    const exit = await nextGame.trigger({ params: { code: room.code } });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    registry.refresh(roomAtom(room.code));
  }

  async function load() {
    if (chosen === "") return;
    const exit = await loadPack.trigger({ params: { code: room.code }, payload: { packId: chosen } });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    const title = choices.find((pack) => pack.id === chosen)?.title ?? "";
    toast.success(m.room_pack_loaded({ title }));
  }
</script>

{#if progress || isHost}
  <section class="host-tools" aria-label={isHost ? m.room_tools_label() : m.room_plan_label()}>
    {#if progress}
      <div class="host-tools__plan">
        {#if current}<GameProp gameId={current.gameId} size="sm" />{/if}
        <div class="host-tools__text">
          <span class="host-tools__eyebrow">
            {m.room_plan_progress({ title: progress.title, position: progress.position, total: progress.total })}
          </span>
          <span class="host-tools__title">
            {#if current}
              {gameLabel(current.gameId)} · {current.packTitle}
            {:else}
              {m.room_plan_finished()}
            {/if}
          </span>
        </div>
        {#if isHost && plan._tag === "Playing"}
          <Button size="sm" disabled={nextGame.isRunning} onclick={advance}>
            {#if upcoming}
              {m.room_plan_next({ game: gameLabel(upcoming.gameId) })}
            {:else}
              {m.room_plan_finish()}
            {/if}
          </Button>
        {/if}
      </div>
    {/if}

    {#if isHost && plan._tag !== "Finished"}
      <div class="host-tools__pack">
        <label class="host-tools__label" for="room-pack">{m.room_pack_label()}</label>
        {#if choices.length === 0}
          <a class="host-tools__link" href="/app/library/new?game={room.mode}">
            {m.nights_create_pack({ game: gameLabel(room.mode) })}
          </a>
        {:else}
          <select id="room-pack" class="host-tools__select" bind:value={chosen}>
            <option value="" disabled>{m.nights_pack_placeholder()}</option>
            {#each choices as pack (pack.id)}
              <option value={pack.id}>{pack.title}</option>
            {/each}
          </select>
          <Button variant="secondary" size="sm" disabled={chosen === "" || loadPack.isRunning} onclick={load}>
            {m.room_pack_load()}
          </Button>
        {/if}
      </div>
    {/if}
  </section>
{/if}

<style>
  .host-tools {
    display: grid;
    gap: var(--space-3);
    margin-bottom: var(--space-4);
    padding: var(--space-3);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
  }

  .host-tools__plan,
  .host-tools__pack {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
  }

  .host-tools__plan + .host-tools__pack {
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border);
  }

  .host-tools__text {
    display: grid;
    flex: 1 1 12rem;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .host-tools__eyebrow,
  .host-tools__label {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .host-tools__title {
    font-weight: var(--font-weight-medium);
  }

  .host-tools__select {
    flex: 1 1 12rem;
    min-height: var(--space-9, 2.25rem);
    padding-inline: var(--space-2);
    color: var(--color-foreground);
    font: inherit;
    background: var(--color-background);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
  }

  .host-tools__link {
    color: var(--color-foreground);
    text-decoration: underline;
  }
</style>
