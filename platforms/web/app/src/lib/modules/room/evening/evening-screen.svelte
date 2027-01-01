<script lang="ts">
  import type { Snippet } from "svelte";
  import Trophy from "@lucide/svelte/icons/trophy";
  import { EmptyState } from "@partyround/ui/empty-state";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";
  import EveningScoreTable from "./evening-score-table.svelte";
  import type { EveningSummary } from "./evening-summary";

  type Props = {
    summary: EveningSummary;
    viewerId?: string;
    /** The podium of the evening's totals, drawn by the page (it owns the game's podium). */
    podium: Snippet;
  };

  let { summary, viewerId, podium }: Props = $props();
</script>

<!-- The evening at a glance: who stood on the podium over every game, then the score game by
     game. An evening that scored nothing says so instead of drawing an empty table. -->
{#if summary.games.length > 0}
  <div class="evening-screen">
    {@render podium()}
    <Section title={m.room_evening_table()} level={2} body="list">
      <EveningScoreTable {summary} {viewerId} />
    </Section>
  </div>
{:else}
  <EmptyState title={m.room_evening_empty()}>
    {#snippet media()}<Trophy />{/snippet}
  </EmptyState>
{/if}

<style>
  .evening-screen {
    display: grid;
    gap: var(--space-5);
    min-width: 0;
  }
</style>
