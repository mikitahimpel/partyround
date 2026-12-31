<script lang="ts">
  import type { Snippet } from "svelte";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Button } from "@partyround/ui/button";
  import Confetti from "$lib/ui/components/confetti.svelte";
  import FinishedRankedList from "./finished/finished-ranked-list.svelte";
  import GamePhase from "./scaffold/game-phase.svelte";
  import Podium from "./podium.svelte";
  import { getRoomExit } from "./room-exit";
  import { splitPodium } from "@partyround/game-sdk";
  import type { RankedStanding } from "./podium/standings";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    kicker?: string;
    title?: string;
    subtitle?: string;
    /** Every player's final rank. Places up to third take the podium, the rest a list. */
    standings?: ReadonlyArray<RankedStanding>;
    body?: Snippet;
    /** Game actions shown beside "Back to dashboard", such as playing again. */
    actions?: Snippet;
  };

  let {
    kicker = m.game_finished_kicker(),
    title = m.game_finished_title(),
    subtitle = m.game_finished_subtitle(),
    standings = [],
    body,
    actions,
  }: Props = $props();

  const split = $derived(splitPodium(standings));
  // A guest has no dashboard: the room sends them home instead.
  const roomExit = getRoomExit({
    href: "/app/dashboard",
    label: m.game_finished_back_to_dashboard(),
  });
  const exit = $derived(roomExit());
</script>

<GamePhase status="finished" class="finished-phase room-fill">
  <Confetti />

  <header class="finished-phase__head" aria-live="polite">
    <span class="finished-phase__eyebrow">{kicker}</span>
    <h1 class="finished-phase__title">{title}</h1>
    <p class="finished-phase__subtitle">{subtitle}</p>
  </header>

  {#if split.podium.length > 0}
    <Podium places={split.podium} />
  {/if}

  {#if split.rest.length > 0}
    <FinishedRankedList entries={split.rest} />
  {/if}

  {#if body}
    <div class="finished-phase__body">
      {@render body()}
    </div>
  {/if}

  <ActionBar label={m.game_finished_title()}>
    <Button href={exit.href} size="lg" variant={actions ? "secondary" : "default"}>
      {exit.label}
    </Button>
    {@render actions?.()}
  </ActionBar>
</GamePhase>

<style>
  /* A results screen fills the room down to the window's foot (see RoomFrame), so its one bar
     rests on the bottom edge as the lobby's does, not under the last row. */
  :global(.finished-phase) {
    position: relative;
  }

  /* Outranks GamePhase's grid, whose rows would otherwise stretch to the window's height. */
  :global(.game-phase.finished-phase.room-fill) {
    display: flex;
    flex-direction: column;
  }

  :global(.finished-phase) > :global(*) {
    min-width: 0;
  }

  :global(.finished-phase) :global([data-slot="action-bar"]) {
    margin-top: auto;
  }

  .finished-phase__head {
    display: grid;
    gap: var(--space-1);
    padding-top: var(--space-2);
  }

  .finished-phase__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }

  .finished-phase__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
  }

  .finished-phase__subtitle {
    max-width: 36rem;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .finished-phase__body {
    min-width: 0;
  }
</style>
