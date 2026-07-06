<script lang="ts">
  import type { Snippet } from "svelte";
  import { Button } from "$lib/ui/components/button";
  import Confetti from "$lib/ui/components/confetti.svelte";
  import AvatarCircle from "$lib/ui/components/avatar-circle.svelte";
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
    /** Top-3 in score order. When provided, the closing scene leads with a celebration hero + podium runners. */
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

  const sortedEntries = $derived(
    podiumEntries ? [...podiumEntries].sort((a, b) => b.score - a.score) : [],
  );
  const winner = $derived(sortedEntries[0]);
  const runners = $derived(sortedEntries.slice(1, 3));
  const hasPodium = $derived(sortedEntries.length > 0);
</script>

<GamePhase status="finished" animate={false} class="finished-phase">
  <section class="finished-phase__stage" aria-live="assertive">
    <Confetti />
    <div class="finished-phase__eyebrow">
      <i></i>
      {kicker}
    </div>

    {#if hasPodium && winner}
      <div class="finished-phase__winner-block" data-reveal="winner">
        <div class="finished-phase__winner-identity">
          <div class="finished-phase__avatar-orbit" aria-hidden="true">
            <AvatarCircle name={winner.name} size="lg" />
          </div>
          <h1 class="finished-phase__winner-name" title={winner.name}>
            {winner.name}
          </h1>
        </div>
        <p class="finished-phase__winner-score">
          <span class="finished-phase__winner-score-value">{winner.score}</span>
          <span class="finished-phase__winner-score-suffix">{m.game_podium_points_suffix()}</span>
          <span class="finished-phase__winner-score-divider" aria-hidden="true"></span>
          <span class="finished-phase__winner-score-tag">{m.game_podium_round_winner_badge()}</span>
        </p>
      </div>
    {:else}
      <div class="finished-phase__winner-block" data-reveal="winner">
        <h1 class="finished-phase__winner-name finished-phase__winner-name--fallback">
          {title}
        </h1>
        <p class="finished-phase__fallback-copy">{subtitle}</p>
      </div>
    {/if}
  </section>

  {#if runners.length > 0}
    <div class="finished-phase__runners-wrap">
      <Podium entries={runners} variant="reveal" winnerScore={winner?.score} />
    </div>
  {/if}

  {#if body}
    <div class="finished-phase__body">
      {@render body()}
    </div>
  {/if}

  <footer class="finished-phase__actions">
    <Button href="/app/dashboard" class="finished-phase__cta" size="lg">
      {m.game_finished_back_to_dashboard()}
    </Button>
  </footer>
</GamePhase>

<style>
  /* §4.6 — finished is the only phase that hides the rail. Force a single full-width
     column at lg+ so the winner hero, runners, and scoreboard claim the entire stage. */
  :global(.finished-phase) {
    position: relative;
    z-index: 2;
    gap: 1.4rem;
    grid-template-columns: minmax(0, 1fr);
  }

  @media (min-width: 1024px) {
    :global(.finished-phase) {
      gap: 1.6rem;
    }
  }

  :global(.finished-phase) > * {
    min-width: 0;
    width: 100%;
  }

  /* ----------------------------------------------------------------
     The closing-scene stage.
     Single column, dark hero, orange #ff9a4b dominates.
     ---------------------------------------------------------------- */

  .finished-phase__stage {
    position: relative;
    display: grid;
    width: 100%;
    gap: 1.4rem;
    padding: 2rem 1.5rem 2.4rem;
    overflow: hidden;
    color: #fff;
    background:
      radial-gradient(circle at 10% 8%, rgba(255, 154, 75, 0.38), transparent 22rem),
      radial-gradient(circle at 86% 14%, rgba(245, 215, 92, 0.1), transparent 14rem),
      linear-gradient(155deg, #1a1411 0%, #100b08 56%, #06050a 100%);
    border: 1px solid rgba(255, 154, 75, 0.24);
    border-radius: var(--radius);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
    isolation: isolate;
    animation: finished-stage-rise 720ms cubic-bezier(0.22, 1, 0.36, 1) 80ms both;
  }

  @media (min-width: 1024px) {
    .finished-phase__stage {
      gap: 1.6rem;
      padding: 3rem 2.4rem 3rem;
    }
  }

  /* The eyebrow's parent is display:grid, so `align-self: flex-start` did
     nothing and the pill stretched to the column's full width — which read
     as a fake 100% progress bar across the top of the hero. justify-self: start
     keeps the chip at its content width, where it belongs. */
  .finished-phase__eyebrow {
    position: relative;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-self: start;
    gap: 0.55rem;
    padding: 0.36rem 0.78rem 0.36rem 0.65rem;
    color: rgba(255, 255, 255, 0.88);
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;
    font-size: 0.7rem;
    font-weight: 780;
    letter-spacing: 0;
    text-transform: uppercase;
    background: rgba(255, 154, 75, 0.18);
    border: 1px solid rgba(255, 154, 75, 0.34);
    border-radius: 999px;
  }

  .finished-phase__eyebrow i {
    width: 0.42rem;
    height: 0.42rem;
    background: #ff9a4b;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(255, 154, 75, 0.26);
  }

  .finished-phase__winner-block {
    position: relative;
    z-index: 2;
    display: grid;
    gap: 1rem;
    min-width: 0;
    opacity: 0;
    transform: translateY(24px) scale(0.985);
    animation: finished-winner-pop 760ms cubic-bezier(0.22, 1, 0.36, 1) 360ms forwards;
  }

  @media (min-width: 1024px) {
    .finished-phase__winner-block {
      gap: 1.4rem;
    }
  }

  .finished-phase__winner-identity {
    display: flex;
    align-items: center;
    gap: 1.2rem;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .finished-phase__winner-identity {
      gap: 1.6rem;
    }
  }

  .finished-phase__avatar-orbit {
    position: relative;
    flex-shrink: 0;
    padding: 0.35rem;
    border-radius: 999px;
    background: linear-gradient(135deg, rgba(255, 154, 75, 0.5), rgba(255, 106, 61, 0.06) 60%);
  }

  .finished-phase__avatar-orbit :global(.avatar-circle) {
    width: clamp(3.6rem, 5.4vw, 4.8rem);
    height: clamp(3.6rem, 5.4vw, 4.8rem);
    box-shadow: 0 16px 32px rgba(0, 0, 0, 0.38);
  }

  /* Display-massive winner name — the room-display ramp (§4.2). */
  .finished-phase__winner-name {
    margin: 0;
    min-width: 0;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(3rem, 9vw, 7rem);
    font-weight: 680;
    line-height: 0.92;
    letter-spacing: 0;
    overflow-wrap: anywhere;
    text-shadow: 0 0 60px rgba(255, 154, 75, 0.22);
  }

  .finished-phase__winner-name--fallback {
    font-size: clamp(2.6rem, 7vw, 5rem);
  }

  .finished-phase__fallback-copy {
    margin: 0;
    max-width: 36ch;
    color: rgba(255, 255, 255, 0.66);
    font-size: 1rem;
    line-height: 1.55;
  }

  .finished-phase__winner-score {
    display: inline-flex;
    align-items: baseline;
    gap: 0.55rem;
    margin: 0;
    color: rgba(255, 255, 255, 0.92);
    font-variant-numeric: tabular-nums;
  }

  .finished-phase__winner-score-value {
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.85rem, 3.6vw, 2.6rem);
    font-weight: 680;
    line-height: 1;
    color: #ff9a4b;
  }

  .finished-phase__winner-score-suffix {
    font-size: 0.78rem;
    font-weight: 780;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.54);
  }

  .finished-phase__winner-score-divider {
    width: 1px;
    height: 1rem;
    background: rgba(255, 255, 255, 0.18);
    align-self: center;
  }

  .finished-phase__winner-score-tag {
    font-size: 0.7rem;
    font-weight: 780;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: rgba(255, 154, 75, 0.9);
  }

  /* Runners — Podium component handles 2-col + reveal stagger.
     A section-level warm orange wash sits behind the runner row so the
     cream paper around it reads as part of the celebration, not dead air.
     This is narrower and softer than the layout's global stage radials so
     it doesn't compete with them. */
  .finished-phase__runners-wrap {
    position: relative;
    min-width: 0;
    isolation: isolate;
    padding-block: 1.2rem;
  }

  .finished-phase__runners-wrap::before {
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    content: "";
    background: radial-gradient(
      ellipse 60% 80% at 50% 50%,
      rgba(255, 154, 75, 0.1),
      transparent 70%
    );
  }

  @media (min-width: 1024px) {
    .finished-phase__runners-wrap {
      padding-block: 1.6rem;
    }

    .finished-phase__runners-wrap::before {
      background: radial-gradient(
        ellipse 70% 90% at 50% 50%,
        rgba(255, 154, 75, 0.12),
        transparent 72%
      );
    }
  }

  /* Optional body slot (callers like quiz pass a Scoreboard here). */
  .finished-phase__body {
    min-width: 0;
  }

  /* Actions row — anchored "return to base", tied to the phase orange.
     The button uses the dark default fill plus an orange outline + outer
     glow so it reads as a deliberate return action, not as a modal dismiss
     centered in dead space. */
  .finished-phase__actions {
    display: flex;
    justify-content: center;
    padding-top: 0.4rem;
  }

  /* Chain through .finished-phase__actions to beat the Button primitive's
     own .variant-default { box-shadow } at equal-specificity, since source
     order across components is brittle in scoped styles. */
  .finished-phase__actions :global(.finished-phase__cta) {
    width: min(100%, 22rem);
    min-height: 3.5rem;
    box-shadow:
      0 0 0 1px rgba(255, 154, 75, 0.5),
      0 18px 40px rgba(255, 106, 61, 0.18);
    transition:
      box-shadow var(--duration-base, 200ms) var(--ease-out, ease-out),
      transform var(--duration-base, 200ms) var(--ease-out, ease-out);
  }

  .finished-phase__actions :global(.finished-phase__cta:hover) {
    box-shadow:
      0 0 0 1px rgba(255, 154, 75, 0.75),
      0 22px 50px rgba(255, 106, 61, 0.28);
    transform: translateY(-1px);
  }

  .finished-phase__actions :global(.finished-phase__cta:focus-visible) {
    outline: 2px solid rgba(255, 154, 75, 0.8);
    outline-offset: 3px;
  }

  @media (min-width: 1024px) {
    .finished-phase__actions :global(.finished-phase__cta) {
      width: min(100%, 28rem);
      min-height: 4rem;
      font-size: 1.05rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .finished-phase__actions :global(.finished-phase__cta) {
      transition: none;
    }

    .finished-phase__actions :global(.finished-phase__cta:hover) {
      transform: none;
    }
  }

  @keyframes finished-stage-rise {
    from {
      opacity: 0;
      transform: translateY(14px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes finished-winner-pop {
    0% {
      opacity: 0;
      transform: translateY(24px) scale(0.985);
    }
    72% {
      opacity: 1;
      transform: translateY(0) scale(1.024);
    }
    100% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @media (max-width: 640px) {
    .finished-phase__winner-identity {
      flex-direction: column;
      align-items: flex-start;
      gap: 1rem;
    }

    .finished-phase__winner-score {
      flex-wrap: wrap;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .finished-phase__stage,
    .finished-phase__winner-block {
      animation: none;
      opacity: 1;
      transform: none;
    }
  }
</style>
