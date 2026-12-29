<script lang="ts">
  import { CLUES_PER_ROUND, LOCK_POINTS } from "@partyround/game-signal";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    clues: ReadonlyArray<string>;
    /** The clue on screen now; null once the round is over and every slot is history. */
    current: number | null;
  };

  let { clues, current }: Props = $props();

  const STAGES = Array.from({ length: CLUES_PER_ROUND }, (_, index) => index + 1);

  const pointsFor = (stage: number) => LOCK_POINTS[stage as keyof typeof LOCK_POINTS];
</script>

<ol class="clue-track" aria-label={m.game_signal_clues_label()}>
  {#each STAGES as stage (stage)}
    {const word = $derived(clues[stage - 1])}
    <li
      class={[
        "slot",
        word !== undefined && "is-shown",
        current === stage && "is-current",
        current !== null && stage > current && "is-ahead",
      ]}
      aria-current={current === stage ? "step" : undefined}
    >
      <span class="slot__meta">
        <span>{m.game_signal_clue_number({ number: stage })}</span>
        <span class="slot__points">{m.game_signal_points_short({ points: pointsFor(stage) })}</span>
      </span>
      {#if word !== undefined}
        <span class="slot__word">{word}</span>
      {:else}
        <span class="slot__word slot__word--hidden" aria-label={m.game_signal_clue_hidden()}
          >···</span
        >
      {/if}
    </li>
  {/each}
</ol>

<style>
  .clue-track {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .slot {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-3);
    background: var(--color-surface-sunken);
    border: 1px solid transparent;
    border-radius: var(--card-nested-radius);
    transition:
      background-color var(--duration-base) var(--ease-standard),
      border-color var(--duration-base) var(--ease-standard);
  }

  .slot.is-current {
    background: var(--color-surface);
    border-color: var(--color-foreground);
    box-shadow: var(--shadow-sm);
  }

  .slot__meta {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
  }

  .slot__points {
    font-variant-numeric: tabular-nums;
  }

  .slot__word {
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
    line-height: var(--leading-tight);
    overflow-wrap: anywhere;
  }

  /* A new clue lands like a card turned face up: short rise, no bounce. */
  .slot.is-shown .slot__word {
    animation: slot-reveal var(--duration-enter) var(--ease-out) both;
  }

  .slot__word--hidden {
    color: var(--color-foreground-subtle);
    letter-spacing: 0.2em;
  }

  .slot.is-ahead .slot__word--hidden {
    opacity: 0.5;
  }

  @keyframes slot-reveal {
    from {
      opacity: 0;
      transform: translateY(6px);
      filter: blur(2px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .slot.is-shown .slot__word {
      animation: slot-fade var(--duration-base) ease both;
    }

    @keyframes slot-fade {
      from {
        opacity: 0;
      }
    }
  }
</style>
