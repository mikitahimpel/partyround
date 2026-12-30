<script lang="ts">
  import type { GameModeId } from "@partyround/schema";
  import { Mark } from "$lib/components/mark";
  import { createModes } from "./create-modes";

  type Props = {
    mode: GameModeId;
    labelledBy: string;
    onModeChange: (next: GameModeId) => void;
  };

  let { mode, labelledBy, onModeChange }: Props = $props();

  const modes = createModes();
</script>

<div class="mode-tiles" role="group" aria-labelledby={labelledBy} style:--mode-count={modes.length}>
  {#each modes as option (option.id)}
    <button
      type="button"
      class="mode-tile"
      aria-pressed={mode === option.id}
      style:--mode-color="var(--color-game-{option.id})"
      onclick={() => onModeChange(option.id)}
    >
      <Mark name={option.id} size="var(--space-12)" />
      <span class="mode-tile__text">
        <span class="mode-tile__title">{option.title}</span>
        <span class="mode-tile__description">{option.description}</span>
      </span>
      <span class="mode-tile__radio" aria-hidden="true"></span>
    </button>
  {/each}
</div>

<style>
  .mode-tiles {
    display: grid;
    grid-template-columns: repeat(var(--mode-count), minmax(0, 1fr));
    gap: var(--space-2);
  }

  .mode-tile {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "thumb radio"
      "text text";
    gap: var(--space-3);
    align-items: start;
    min-height: var(--space-16);
    padding: var(--space-3);
    color: var(--color-foreground);
    text-align: left;
    background: var(--color-surface);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--card-nested-radius);
    font: inherit;
    cursor: pointer;
    transition:
      background-color var(--duration-fast) ease,
      border-color var(--duration-fast) ease,
      box-shadow var(--duration-fast) ease,
      transform var(--duration-fast) var(--ease-out);
  }

  .mode-tile:active {
    transform: scale(0.98);
  }

  .mode-tile:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  /* The chosen game answers in its own colour. */
  .mode-tile[aria-pressed="true"] {
    border-color: var(--mode-color);
    box-shadow: inset 0 0 0 1px var(--mode-color);
  }

  @media (hover: hover) and (pointer: fine) {
    .mode-tile:hover {
      background: var(--color-fill);
    }
  }

  .mode-tile > :global(:first-child) {
    grid-area: thumb;
  }

  .mode-tile__text {
    grid-area: text;
    display: grid;
    min-width: 0;
  }

  .mode-tile__title {
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
  }

  .mode-tile__description {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }

  .mode-tile__radio {
    grid-area: radio;
    width: var(--space-4);
    height: var(--space-4);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--pill-radius);
    transition:
      border-color var(--duration-fast) ease,
      border-width var(--duration-fast) var(--ease-out);
  }

  .mode-tile[aria-pressed="true"] .mode-tile__radio {
    border: 5px solid var(--mode-color);
  }

  @media (max-width: 639px) {
    .mode-tiles {
      grid-template-columns: 1fr;
    }

    .mode-tile {
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: "thumb text radio";
      align-items: center;
    }
  }
</style>
