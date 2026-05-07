<script lang="ts">
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";

  interface PodiumEntry {
    name: string;
    score: number;
  }

  type Props = {
    entries: ReadonlyArray<PodiumEntry>;
  };
  let { entries }: Props = $props();

  const top3 = $derived([...entries].sort((a, b) => b.score - a.score).slice(0, 3));

  const rankLabel = (rank: number) => (rank === 1 ? "Winner" : `Place ${rank}`);
</script>

{#if top3.length > 0}
  <section class="results-rank-overview" aria-label="Top results">
    {#each top3 as entry, i}
      {@const rank = i + 1}
      <article class="results-rank-card results-rank-card--rank-{rank}">
        <div class="results-rank-card__topline">
          <span class="results-rank-card__rank">{rankLabel(rank)}</span>
          {#if rank === 1}
            <span class="results-rank-card__badge">Round winner</span>
          {/if}
        </div>
        <div class="results-rank-card__body">
          <div class="results-rank-card__identity">
            <AvatarCircle name={entry.name} size={rank === 1 ? "lg" : "sm"} />
            <h3 class="results-rank-card__name" title={entry.name}>{entry.name}</h3>
          </div>
          <p class="results-rank-card__score">
            <span>{entry.score}</span>
            <span>pts</span>
          </p>
        </div>
      </article>
    {/each}
  </section>
{/if}
