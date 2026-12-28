<script lang="ts">
  import PodiumCard from "./podium/podium-card.svelte";
  import type { Place } from "./podium/standings";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    /** Places up to third, winners first; a tied place holds several players. */
    places: ReadonlyArray<Place>;
  };
  let { places }: Props = $props();

  const topScore = $derived(places[0]?.standings[0]?.score);

  function gapOf(place: Place) {
    const score = place.standings[0]?.score;
    if (place.rank === 1 || topScore === undefined || score === undefined) return null;
    return Math.max(0, topScore - score);
  }
</script>

{#if places.length > 0}
  <section class="podium" data-count={places.length} aria-label={m.game_podium_results_aria()}>
    {#each places as place, index (place.rank)}
      <PodiumCard {place} {index} gap={gapOf(place)} />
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

  .podium > :global(:first-child) {
    grid-column: 1 / -1;
  }

  /* With one runner-up there is no pair to share the row, so it takes the full width. */
  .podium[data-count="1"],
  .podium[data-count="2"] {
    grid-template-columns: minmax(0, 1fr);
  }

  @media (min-width: 768px) {
    .podium {
      grid-template-columns: minmax(0, 2fr) repeat(2, minmax(0, 1fr));
      align-items: stretch;
    }

    .podium > :global(:first-child) {
      grid-column: auto;
    }

    .podium[data-count="2"] {
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    }

    .podium[data-count="1"] {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
