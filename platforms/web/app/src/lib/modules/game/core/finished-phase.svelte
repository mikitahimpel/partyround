<script lang="ts">
  import type { Snippet } from "svelte";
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

<GamePhase status="finished" class="finished-phase">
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

  <footer class="finished-phase__actions">
    <Button href={exit.href} size="lg" variant={actions ? "outline" : "default"}>
      {exit.label}
    </Button>
    {@render actions?.()}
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

  .finished-phase__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-3);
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
