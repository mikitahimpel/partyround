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

<style>
  .results-rank-overview {
    display: grid;
    width: min(100%, 44rem);
    min-width: 0;
    grid-template-columns: minmax(0, 1.22fr) repeat(2, minmax(0, 0.92fr));
    gap: 0.72rem;
    margin: 0.25rem auto 0.25rem;
  }

  .results-rank-card {
    position: relative;
    display: grid;
    min-width: 0;
    min-height: 8.4rem;
    align-content: space-between;
    gap: 1rem;
    padding: 0.9rem;
    overflow: hidden;
    color: #101014;
    background: #fff;
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: 0.5rem;
    box-shadow: 0 1px 2px rgba(16, 16, 20, 0.05);
  }

  .results-rank-card::before {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 3px;
    content: "";
    background: var(--rank-accent, rgba(16, 16, 20, 0.18));
  }

  .results-rank-card--rank-1 {
    --rank-accent: linear-gradient(90deg, #23b7d2, #7a5cff 35%, #ff6a3d 70%, #f5d75c);
    background: linear-gradient(180deg, rgba(255, 250, 242, 0.92), rgba(255, 255, 255, 0.98)), #fff;
    border-color: rgba(255, 106, 61, 0.26);
    box-shadow:
      0 1px 2px rgba(16, 16, 20, 0.06),
      0 18px 44px rgba(255, 106, 61, 0.08);
  }

  .results-rank-card--rank-2 {
    --rank-accent: #23b7d2;
  }

  .results-rank-card--rank-3 {
    --rank-accent: #7a5cff;
  }

  .results-rank-card__topline {
    display: flex;
    min-width: 0;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
  }

  .results-rank-card__rank,
  .results-rank-card__badge {
    display: inline-flex;
    align-items: center;
    min-height: 1.35rem;
    font-size: 0.66rem;
    font-weight: 760;
    line-height: 1;
    text-transform: uppercase;
  }

  .results-rank-card__rank {
    color: rgba(16, 16, 20, 0.52);
    font-variant-numeric: tabular-nums;
  }

  .results-rank-card__badge {
    padding-inline: 0.46rem;
    color: #9a3412;
    background: rgba(245, 215, 92, 0.28);
    border: 1px solid rgba(255, 106, 61, 0.16);
    border-radius: 999px;
  }

  .results-rank-card__body {
    display: flex;
    min-width: 0;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
  }

  .results-rank-card__identity {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 0.7rem;
  }

  .results-rank-card__name {
    min-width: 0;
    margin: 0;
    overflow: hidden;
    color: #101014;
    font-size: clamp(0.94rem, 2.2vw, 1.05rem);
    font-weight: 720;
    line-height: 1.18;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .results-rank-card__score {
    display: inline-flex;
    flex-shrink: 0;
    align-items: baseline;
    gap: 0.3rem;
    margin: 0;
    color: #101014;
    font-variant-numeric: tabular-nums;
  }

  .results-rank-card__score span:first-child {
    font-size: clamp(1.55rem, 4vw, 2.05rem);
    font-weight: 780;
    line-height: 0.95;
  }

  .results-rank-card--rank-1 .results-rank-card__score span:first-child {
    font-size: clamp(1.95rem, 5vw, 2.55rem);
  }

  .results-rank-card__score span:last-child {
    color: rgba(16, 16, 20, 0.5);
    font-size: 0.78rem;
    font-weight: 700;
    text-transform: uppercase;
  }

  @media (max-width: 640px) {
    .results-rank-overview {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.6rem;
    }

    .results-rank-card {
      min-height: 6.5rem;
      padding: 0.82rem;
    }

    .results-rank-card__body {
      flex-direction: column;
      align-items: flex-start;
      gap: 0.72rem;
    }

    .results-rank-card--rank-1 {
      grid-column: 1 / -1;
    }

    .results-rank-card--rank-1 .results-rank-card__body {
      flex-direction: row;
      align-items: flex-end;
    }
  }

  @media (max-width: 380px) {
    .results-rank-card--rank-1 .results-rank-card__body {
      flex-direction: column;
      align-items: flex-start;
    }
  }
</style>
