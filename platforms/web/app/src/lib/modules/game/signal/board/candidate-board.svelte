<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import Lock from "@lucide/svelte/icons/lock";
  import Target from "@lucide/svelte/icons/crosshair";
  import X from "@lucide/svelte/icons/x";
  import * as m from "$lib/paraglide/messages";
  import type { CandidateMark } from "./candidate-marks";

  type Props = {
    candidates: ReadonlyArray<string>;
    marks: ReadonlyArray<CandidateMark>;
    label: string;
    onPick?: (index: number) => void;
    disabled?: boolean;
  };

  let { candidates, marks, label, onPick, disabled = false }: Props = $props();

  const pickable = $derived(onPick !== undefined && !disabled);

  const markOf = (index: number): CandidateMark => marks[index] ?? { _tag: "Open" };

  const isPickable = (mark: CandidateMark) => mark._tag === "Open" || mark._tag === "Chosen";

  const pickersOf = (mark: CandidateMark) =>
    mark._tag === "Correct" || mark._tag === "Missed" ? mark.pickers : [];
</script>

<ol class="candidates" aria-label={label}>
  {#each candidates as word, index (word)}
    {const mark = $derived(markOf(index))}
    {const pickers = $derived(pickersOf(mark))}
    <li>
      <button
        type="button"
        class={["candidate", `is-${mark._tag.toLowerCase()}`]}
        disabled={!pickable || !isPickable(mark)}
        aria-pressed={mark._tag === "Locked" || mark._tag === "Chosen"}
        onclick={() => onPick?.(index)}
      >
        <span class="candidate__word">{word}</span>
        {#if mark._tag === "Target"}
          <span class="candidate__tag"><Target />{m.game_signal_candidate_target()}</span>
        {:else if mark._tag === "Locked"}
          <span class="candidate__tag"><Lock />{m.game_signal_candidate_locked()}</span>
        {:else if mark._tag === "Correct"}
          <span class="candidate__tag"><Check />{m.game_signal_candidate_target()}</span>
        {:else if mark._tag === "Missed"}
          <span class="candidate__tag"><X />{m.game_signal_candidate_missed()}</span>
        {/if}
        {#if pickers.length > 0}
          <span class="candidate__pickers">{pickers.join(", ")}</span>
        {/if}
      </button>
    </li>
  {/each}
</ol>

<style>
  .candidates {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  @media (min-width: 640px) {
    .candidates {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--space-3);
    }
  }

  .candidate {
    display: grid;
    align-content: center;
    justify-items: start;
    gap: var(--space-1);
    width: 100%;
    min-height: 5.25rem;
    padding: var(--space-3) var(--space-4);
    color: var(--color-foreground);
    text-align: left;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
    box-shadow: var(--shadow-xs);
    transition:
      transform var(--duration-fast) var(--ease-out),
      background-color var(--duration-fast) var(--ease-standard),
      border-color var(--duration-fast) var(--ease-standard),
      opacity var(--duration-base) var(--ease-standard);
  }

  .candidate:enabled {
    cursor: pointer;
  }

  /* A word nobody can pick yet reads as a card on the table, not as a button. */
  .candidate.is-open:disabled {
    background: var(--color-surface-sunken);
    border-color: transparent;
    box-shadow: none;
  }

  .candidate:enabled:active {
    transform: scale(0.97);
  }

  @media (hover: hover) and (pointer: fine) {
    .candidate:enabled:hover {
      background: var(--color-surface-raised);
      border-color: var(--color-border-strong);
    }
  }

  .candidate:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .candidate__word {
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--text-title-3--letter-spacing);
    line-height: var(--leading-tight);
    overflow-wrap: anywhere;
  }

  .candidate__tag {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
  }

  .candidate__tag :global(svg) {
    width: 0.85rem;
    height: 0.85rem;
  }

  .candidate__pickers {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .candidate.is-dimmed {
    opacity: 0.45;
    box-shadow: none;
  }

  .candidate.is-target,
  .candidate.is-correct {
    color: var(--color-accent-foreground);
    background: var(--color-accent);
    border-color: var(--color-accent);
  }

  .candidate.is-target .candidate__pickers,
  .candidate.is-correct .candidate__pickers {
    color: inherit;
    opacity: 0.85;
  }

  .candidate.is-chosen {
    border-color: var(--color-primary);
    box-shadow: inset 0 0 0 1px var(--color-primary);
  }

  .candidate.is-locked {
    color: var(--color-primary-foreground);
    background: var(--color-primary);
    border-color: var(--color-primary);
  }

  .candidate.is-missed {
    background: var(--color-danger-soft);
    border-color: transparent;
  }

  .candidate.is-missed .candidate__tag {
    color: var(--color-danger-text);
  }
</style>
