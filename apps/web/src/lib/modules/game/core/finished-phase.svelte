<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "@partyround/ui/button";
  import Confetti from "$lib/ui/components/confetti.svelte";
  import FinishedRankedList from "./finished/finished-ranked-list.svelte";
  import GamePhase from "./scaffold/game-phase.svelte";
  import Podium from "./podium.svelte";
  import * as m from "$lib/paraglide/messages";

  interface PodiumEntry {
    name: string;
    score: number;
  }

  type Props = {
    kicker?: string;
    title?: string;
    subtitle?: string;
    /** Every player's final score. The top three take the podium, the rest a ranked list. */
    podiumEntries?: ReadonlyArray<PodiumEntry>;
    body?: Snippet;
  };

  let {
    kicker = m.game_finished_kicker(),
    title = m.game_finished_title(),
    subtitle = m.game_finished_subtitle(),
    podiumEntries,
    body,
  }: Props = $props();

  const PODIUM_SIZE = 3;

  const sortedEntries = $derived(
    podiumEntries ? [...podiumEntries].sort((a, b) => b.score - a.score) : [],
  );
  const restEntries = $derived(sortedEntries.slice(PODIUM_SIZE));
</script>

<GamePhase status="finished" class="finished-phase">
  <Confetti />

  <header class="finished-phase__head" aria-live="polite">
    <span class="finished-phase__eyebrow">{kicker}</span>
    <h1 class="finished-phase__title">{title}</h1>
    <p class="finished-phase__subtitle">{subtitle}</p>
  </header>

  {#if sortedEntries.length > 0}
    <Podium entries={sortedEntries} />
  {/if}

  {#if restEntries.length > 0}
    <FinishedRankedList entries={restEntries} firstRank={PODIUM_SIZE + 1} />
  {/if}

  {#if body}
    <div class="finished-phase__body">
      {@render body()}
    </div>
  {/if}

  <footer class="finished-phase__actions">
    <Button href="/app/dashboard" size="lg">
      {m.game_finished_back_to_dashboard()}
    </Button>
  </footer>
</GamePhase>

<style>
  :global(.finished-phase) {
    position: relative;
  }

  .finished-phase__head {
    display: grid;
    gap: var(--space-1);
    padding-top: var(--space-2);
  }

  .finished-phase__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-micro);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-micro--line-height);
    letter-spacing: 0.04em;
    text-transform: uppercase;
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

  .finished-phase__actions {
    display: flex;
    justify-content: flex-end;
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border);
  }

  .finished-phase__actions :global([data-slot="button"]) {
    min-width: 14rem;
  }

  @media (max-width: 639px) {
    .finished-phase__actions :global([data-slot="button"]) {
      width: 100%;
    }
  }
</style>
