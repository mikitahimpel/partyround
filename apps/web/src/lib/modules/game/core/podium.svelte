<script lang="ts">
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";
  import * as m from "$lib/paraglide/messages";

  interface PodiumEntry {
    name: string;
    score: number;
  }

  type Variant = "cards" | "reveal";

  type Props = {
    entries: ReadonlyArray<PodiumEntry>;
    /** "cards" = inline 3-card grid (mid-game round-ended); receives all entries, ranks them top-3.
     *  "reveal" = runners grid for the closing scene; receives only the runners (rank-2+), since
     *  the FinishedPhase parent owns the winner hero. */
    variant?: Variant;
    /** Reveal-variant only. Used to compute "N pts behind winner" on each runner card.
     *  Parent owns the winner hero so the winner's score isn't in `entries`. */
    winnerScore?: number;
  };
  let { entries, variant = "cards", winnerScore }: Props = $props();

  const top3 = $derived([...entries].sort((a, b) => b.score - a.score).slice(0, 3));
  const revealRunners = $derived([...entries].sort((a, b) => b.score - a.score).slice(0, 2));

  const rankLabel = (rank: number) =>
    rank === 1 ? m.game_podium_rank_winner() : m.game_podium_rank_place({ rank });
</script>

{#if top3.length > 0}
  {#if variant === "reveal"}
    {#if revealRunners.length > 0}
      <section class="podium-reveal" aria-label={m.game_podium_results_aria()}>
        <div class="podium-reveal__runners">
          {#each revealRunners as entry, i (entry.name + i)}
            {@const rank = i + 2}
            {@const gap =
              typeof winnerScore === "number" ? Math.max(0, winnerScore - entry.score) : null}
            <article
              class="podium-reveal__runner podium-reveal__runner--rank-{rank}"
              data-reveal="runner"
              style:--runner-index={i}
            >
              <span class="podium-reveal__runner-rank">{rankLabel(rank)}</span>
              <div class="podium-reveal__runner-body">
                <div class="podium-reveal__runner-avatar-halo">
                  <AvatarCircle name={entry.name} size="lg" />
                </div>
                <h3 class="podium-reveal__runner-name" title={entry.name}>{entry.name}</h3>
              </div>
              <div class="podium-reveal__runner-meta">
                <p class="podium-reveal__runner-score">
                  <span class="podium-reveal__runner-score-value">{entry.score}</span>
                  <span class="podium-reveal__runner-score-suffix"
                    >{m.game_podium_points_suffix()}</span
                  >
                </p>
                {#if gap !== null && gap > 0}
                  <p class="podium-reveal__runner-gap">
                    {m.game_podium_gap_behind_winner({ gap })}
                  </p>
                {/if}
              </div>
            </article>
          {/each}
        </div>
      </section>
    {/if}
  {:else}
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
{/if}

<style>
  /* ============================================================
     "reveal" variant — the closing-scene podium.
     A full-bleed dark winner stage with rank-2/3 cards below.
     Type ramp inline per direction §4.2 (room-display ramp).
     ============================================================ */

  .podium-reveal {
    display: grid;
    gap: 1rem;
    min-width: 0;
  }

  /* Runners — two earned podium objects. Silver-paper for place 2,
     copper-paper for place 3. Asymmetric scale at lg+ so place 2 reads
     as the higher-rank object visually. */
  .podium-reveal__runners {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.85rem;
    align-items: end;
  }

  @media (min-width: 768px) {
    .podium-reveal__runners {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 1.2rem;
    }
  }

  @media (min-width: 1024px) {
    .podium-reveal__runners {
      grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
      gap: 1.5rem;
      align-items: end;
    }
  }

  /* Per-rank surface tokens. Set on the runner root, consumed downstream
     for the surface fill, halo, score gradient, and inset highlight.
     Defaults match the mobile (frost-white) baseline so non-lg+ is unchanged. */
  .podium-reveal__runner--rank-2 {
    --runner-surface: #fff;
    --runner-border: rgba(16, 16, 20, 0.1);
    --runner-top-edge: rgba(255, 255, 255, 0);
    --runner-inset-highlight: rgba(255, 255, 255, 0);
    --runner-halo: 0 0 0 0 transparent;
    --runner-score-fill: #c8511f;
    --runner-score-gradient: none;
  }

  .podium-reveal__runner--rank-3 {
    --runner-surface: #fff;
    --runner-border: rgba(16, 16, 20, 0.1);
    --runner-top-edge: rgba(255, 255, 255, 0);
    --runner-inset-highlight: rgba(255, 255, 255, 0);
    --runner-halo: 0 0 0 0 transparent;
    --runner-score-fill: #101014;
    --runner-score-gradient: none;
  }

  .podium-reveal__runner {
    position: relative;
    display: grid;
    gap: 1rem;
    padding: 1.4rem 1.5rem;
    overflow: hidden;
    color: #101014;
    background: var(--runner-surface);
    border: 1px solid var(--runner-border);
    border-radius: var(--radius);
    box-shadow: 0 18px 44px rgba(16, 16, 20, 0.06);
    opacity: 0;
    transform: translateY(18px);
    animation: podium-runner-rise 460ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
    animation-delay: var(--runner-stagger, 350ms);
  }

  /* Stagger: winner hero appears around 360ms (see finished-phase.svelte
     keyframe @ 360ms). Place 3 (index 1) lands at 350ms so it builds
     under the winner, then place 2 (index 0, the closer challenger) lands
     at 550ms so it reads as the "last to fall" in the reveal. */
  .podium-reveal__runner[style*="--runner-index:0"] {
    --runner-stagger: 550ms;
  }

  .podium-reveal__runner[style*="--runner-index:1"] {
    --runner-stagger: 350ms;
  }

  @media (min-width: 1024px) {
    .podium-reveal__runner {
      gap: 1.4rem;
      padding: 2rem 2.2rem;
      align-self: end;
      border-radius: 10px;
      box-shadow:
        0 22px 56px rgba(16, 16, 20, 0.1),
        inset 0 1px 0 var(--runner-inset-highlight);
      border-top: 1px solid var(--runner-top-edge);
    }

    .podium-reveal__runner--rank-2 {
      --runner-surface: linear-gradient(
        140deg,
        #f4f4f6 0%,
        #d0d2d8 55%,
        #a8aab0 100%
      );
      --runner-border: rgba(110, 110, 120, 0.38);
      --runner-top-edge: rgba(170, 170, 180, 0.7);
      --runner-inset-highlight: rgba(255, 255, 255, 0.85);
      --runner-halo:
        0 0 0 3px rgba(220, 220, 228, 0.7),
        0 0 22px rgba(170, 170, 180, 0.45);
      --runner-score-gradient: linear-gradient(
        180deg,
        #545459 0%,
        #7a7a82 45%,
        #2a2a2e 100%
      );
      min-height: 14rem;
    }

    .podium-reveal__runner--rank-3 {
      --runner-surface: linear-gradient(
        140deg,
        #f5ede4 0%,
        #d9c4a8 55%,
        #b08960 100%
      );
      --runner-border: rgba(140, 100, 60, 0.4);
      --runner-top-edge: rgba(180, 140, 100, 0.7);
      --runner-inset-highlight: rgba(255, 250, 240, 0.85);
      --runner-halo:
        0 0 0 3px rgba(220, 170, 130, 0.65),
        0 0 22px rgba(180, 120, 70, 0.4);
      --runner-score-gradient: linear-gradient(
        180deg,
        #6a4528 0%,
        #a06840 45%,
        #2e1c0e 100%
      );
      min-height: 11rem;
    }
  }

  /* Clash kicker, tabular. Owns its own row above the body. */
  .podium-reveal__runner-rank {
    color: rgba(16, 16, 20, 0.6);
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    line-height: 1;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
  }

  @media (min-width: 1024px) {
    .podium-reveal__runner-rank {
      font-size: 0.85rem;
    }
  }

  .podium-reveal__runner-body {
    display: flex;
    align-items: center;
    gap: 1rem;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .podium-reveal__runner-body {
      gap: 1.4rem;
    }
  }

  /* Halo wrapper owns the rank-tinted box-shadow so it doesn't fight
     AvatarCircle's own styles for specificity / source order. */
  .podium-reveal__runner-avatar-halo {
    display: inline-flex;
    border-radius: 50%;
  }

  /* Avatar as subject — 3.5rem at lg+ with rank-tinted halo. The avatar
     becomes the celebrated person, not a tiny annotation. */
  @media (min-width: 1024px) {
    .podium-reveal__runner-avatar-halo {
      box-shadow: var(--runner-halo);
    }

    .podium-reveal__runner-body :global(.avatar-circle) {
      width: 3.5rem;
      height: 3.5rem;
      font-size: 1.1rem;
    }
  }

  .podium-reveal__runner-name {
    margin: 0;
    min-width: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.6rem, 3.2vw, 2rem);
    font-weight: 680;
    line-height: 1.02;
    letter-spacing: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (min-width: 1024px) {
    .podium-reveal__runner-name {
      font-size: clamp(1.9rem, 2.6vw, 2.4rem);
    }
  }

  .podium-reveal__runner-meta {
    display: grid;
    gap: 0.4rem;
    min-width: 0;
  }

  .podium-reveal__runner-score {
    display: inline-flex;
    align-items: baseline;
    gap: 0.45rem;
    margin: 0;
    color: #101014;
    font-variant-numeric: tabular-nums;
  }

  .podium-reveal__runner-score-value {
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.85rem, 3vw, 2.3rem);
    font-weight: 680;
    line-height: 1;
    color: var(--runner-score-fill);
  }

  /* Metallic medal sheen on the score number at lg+. background-clip
     paints the gradient through the glyph; the suffix stays muted neutral
     so the gradient reads as the "earned medal" object only. */
  @media (min-width: 1024px) {
    .podium-reveal__runner-score-value {
      font-size: clamp(2.4rem, 3vw, 3rem);
      background: var(--runner-score-gradient);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }
  }

  .podium-reveal__runner-score-suffix {
    color: rgba(16, 16, 20, 0.5);
    font-size: 0.72rem;
    font-weight: 740;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  /* Earned narrative — "N pts behind winner". Only renders when gap > 0
     and a winnerScore was passed. Muted neutral, no rank tint. */
  .podium-reveal__runner-gap {
    margin: 0;
    color: rgba(16, 16, 20, 0.5);
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    line-height: 1;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
  }

  @keyframes podium-runner-rise {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  /* Mobile compact: stack as single column with tighter padding, smaller
     score chip — preserves the "two players ranked below the winner" rhythm. */
  @media (max-width: 640px) {
    .podium-reveal__runner {
      padding: 1.15rem 1.2rem;
      gap: 0.85rem;
    }

    .podium-reveal__runner-name {
      font-size: clamp(1.4rem, 6vw, 1.7rem);
    }

    .podium-reveal__runner-score-value {
      font-size: clamp(1.55rem, 5.5vw, 1.95rem);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .podium-reveal__runner {
      animation: none;
      opacity: 1;
      transform: none;
    }
  }

  /* ============================================================
     "cards" variant — inline 3-card grid used at round-ended.
     Kept identical to the previous behavior so existing call
     sites (scoreboard.svelte) continue to render correctly.
     ============================================================ */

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
    border-radius: var(--radius);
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
    --rank-accent: #ff6a3d;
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
