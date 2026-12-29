<script lang="ts">
  import { CLUES_PER_ROUND } from "@partyround/game-signal";
  import { pickOrder, type CluePicks } from "./clue-picks";

  type Props = {
    grid: ReadonlyArray<string>;
    picks: CluePicks;
    label: string;
    onToggle?: (gridIndex: number) => void;
    disabled?: boolean;
  };

  let { grid, picks, label, onToggle, disabled = false }: Props = $props();

  const isFull = $derived(picks.length >= CLUES_PER_ROUND);
</script>

<div class="clue-grid" role="group" aria-label={label}>
  {#each grid as word, index (word)}
    {const order = $derived(pickOrder(picks, index))}
    {#if onToggle === undefined}
      <span class="clue is-static">
        <span class="clue__word">{word}</span>
      </span>
    {:else}
    <button
      type="button"
      class={["clue", order !== null && "is-picked"]}
      aria-pressed={order !== null}
      disabled={disabled || (isFull && order === null)}
      onclick={() => onToggle(index)}
    >
      {#if order !== null}
        <span class="clue__order" aria-hidden="true">{order}</span>
      {/if}
      <span class="clue__word">{word}</span>
    </button>
    {/if}
  {/each}
</div>

<style>
  .clue-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }

  @media (min-width: 480px) {
    .clue-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  .clue {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-1_5);
    min-height: 3rem;
    padding: var(--space-2) var(--space-2_5);
    color: var(--color-foreground);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    background: var(--color-surface-sunken);
    border: 1px solid transparent;
    border-radius: var(--control-radius);
    cursor: pointer;
    transition:
      transform var(--duration-fast) var(--ease-out),
      background-color var(--duration-fast) var(--ease-standard),
      opacity var(--duration-fast) var(--ease-standard);
  }

  .clue.is-static {
    cursor: default;
  }

  .clue:enabled:active {
    transform: scale(0.96);
  }

  @media (hover: hover) and (pointer: fine) {
    .clue:enabled:not(.is-picked):hover {
      background: var(--color-fill-hover);
    }
  }

  .clue:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .clue:disabled {
    cursor: default;
    opacity: 0.4;
  }

  .clue.is-picked {
    color: var(--color-primary-foreground);
    background: var(--color-primary);
  }

  .clue__order {
    display: inline-grid;
    place-items: center;
    width: 1.25rem;
    height: 1.25rem;
    color: var(--color-primary);
    font-size: var(--text-micro);
    font-weight: var(--font-weight-bold);
    background: var(--color-primary-foreground);
    border-radius: var(--pill-radius);
  }

  .clue__word {
    overflow-wrap: anywhere;
  }
</style>
