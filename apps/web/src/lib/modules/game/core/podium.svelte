<script lang="ts">
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";
  import * as m from "$lib/paraglide/messages";

  interface PodiumEntry {
    name: string;
    score: number;
  }

  type Props = {
    entries: ReadonlyArray<PodiumEntry>;
  };
  let { entries }: Props = $props();

  const top3 = $derived([...entries].sort((a, b) => b.score - a.score).slice(0, 3));

  const rankLabel = (rank: number) =>
    rank === 1 ? m.game_podium_rank_winner() : m.game_podium_rank_place({ rank });
</script>

{#if top3.length > 0}
  <section class="results-rank-overview" aria-label={m.game_podium_results_aria()}>
    {#each top3 as entry, i}
      {@const rank = i + 1}
      <article class="results-rank-card results-rank-card--rank-{rank}">
        <div class="results-rank-card__topline">
          <span class="results-rank-card__rank">{rankLabel(rank)}</span>
          {#if rank === 1}
            <span class="results-rank-card__badge">{m.game_podium_round_winner_badge()}</span>
          {/if}
        </div>
        <div class="results-rank-card__body">
          <div class="results-rank-card__identity">
            <AvatarCircle name={entry.name} size={rank === 1 ? "lg" : "sm"} />
            <h3 class="results-rank-card__name" title={entry.name}>{entry.name}</h3>
          </div>
          <p class="results-rank-card__score">
            <span>{entry.score}</span>
            <span>{m.game_podium_points_suffix()}</span>
          </p>
        </div>
      </article>
    {/each}
  </section>
{/if}
