<script lang="ts">
  import PodiumCard from "./podium/podium-card.svelte";
  import * as m from "$lib/paraglide/messages";

  interface PodiumEntry {
    name: string;
    score: number;
  }

  type Variant = "cards" | "reveal";

  type Props = {
    entries: ReadonlyArray<PodiumEntry>;
    /** "cards" ranks all entries and shows the top three, the winner first.
     *  "reveal" receives only the runners (rank 2+) and shows the next two. */
    variant?: Variant;
    /** Reveal only: the winner's score, for the "pts behind" line on runner cards. */
    winnerScore?: number;
  };
  let { entries, variant = "cards", winnerScore }: Props = $props();

  const PODIUM_SIZE = 3;
  const RUNNER_SLOTS = 2;

  const sorted = $derived([...entries].sort((a, b) => b.score - a.score));
  const isReveal = $derived(variant === "reveal");
  const shown = $derived(sorted.slice(0, isReveal ? RUNNER_SLOTS : PODIUM_SIZE));
  const firstRank = $derived(isReveal ? 2 : 1);
  const topScore = $derived(isReveal ? winnerScore : sorted[0]?.score);

  function gapOf(score: number, rank: number) {
    if (rank === 1 || typeof topScore !== "number") return null;
    return Math.max(0, topScore - score);
  }
</script>

{#if shown.length > 0}
  <section
    class={["podium", { "is-reveal": isReveal }]}
    data-count={shown.length}
    aria-label={m.game_podium_results_aria()}
  >
    {#each shown as entry, index (entry.name + index)}
      <PodiumCard
        name={entry.name}
        score={entry.score}
        rank={firstRank + index}
        gap={gapOf(entry.score, firstRank + index)}
      />
    {/each}
  </section>
{/if}

<style>
  .podium {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
    min-width: 0;
  }

  .podium:not(.is-reveal) > :global(:first-child) {
    grid-column: 1 / -1;
  }

  .podium[data-count="1"] {
    grid-template-columns: minmax(0, 1fr);
  }

  @media (min-width: 768px) {
    .podium:not(.is-reveal) {
      grid-template-columns: minmax(0, 2fr) repeat(2, minmax(0, 1fr));
      align-items: stretch;
    }

    .podium:not(.is-reveal) > :global(:first-child) {
      grid-column: auto;
    }

    .podium:not(.is-reveal)[data-count="2"] {
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    }

    .podium:not(.is-reveal)[data-count="1"] {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
