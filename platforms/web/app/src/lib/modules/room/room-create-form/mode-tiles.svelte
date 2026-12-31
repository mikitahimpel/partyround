<script lang="ts">
  import type { GameModeId } from "@partyround/schema";
  import { Check } from "@lucide/svelte";
  import { enter } from "@partyround/ui/motion";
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

<!-- Each game is a tile set into the card. The chosen one rises out of it (the raised material)
     and takes a check in its colour; no outline marks it. -->
<div class="mode-tiles" role="group" aria-labelledby={labelledBy} style:--mode-count={modes.length}>
  {#each modes as option (option.id)}
    <button
      type="button"
      class="mode-tile"
      aria-pressed={mode === option.id}
      style:--mode-color="var(--color-game-{option.id})"
      onclick={() => onModeChange(option.id)}
    >
      <Mark name={option.id} size="var(--mode-mark-size)" />
      <span class="mode-tile__text">
        <span class="mode-tile__title">{option.title}</span>
        <span class="mode-tile__description">{option.description}</span>
      </span>
      <span class="mode-tile__check" aria-hidden="true">
        {#if mode === option.id}
          <span class="mode-tile__check-mark" in:enter={{ spring: "snappy" }}>
            <Check strokeWidth={3} />
          </span>
        {/if}
      </span>
    </button>
  {/each}
</div>

<style>
  .mode-tiles {
    --mode-mark-size: var(--space-14);
    display: grid;
    grid-template-columns: repeat(var(--mode-count), minmax(0, 1fr));
    gap: var(--space-3);
  }

  .mode-tile {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "thumb check"
      "text text";
    gap: var(--space-3);
    align-items: start;
    /* A chosen tile lifts like a card, so its text keeps the card's padding. */
    padding: var(--card-padding);
    color: var(--color-foreground);
    text-align: left;
    background: var(--color-surface-sunken);
    border: 0;
    border-radius: var(--card-nested-radius);
    box-shadow: none;
    font: inherit;
    cursor: pointer;
    transition:
      var(--press-release),
      background-color var(--duration-fast) ease,
      box-shadow var(--duration-fast) ease;
  }

  .mode-tile:active {
    transform: scale(var(--press-scale));
    transition-duration: var(--duration-press);
  }

  .mode-tile[aria-pressed="true"] {
    background: var(--color-surface-raised);
    box-shadow: var(--elevation-raised);
  }

  @media (hover: hover) and (pointer: fine) {
    .mode-tile:not([aria-pressed="true"]):hover {
      background: var(--color-fill-hover);
    }
  }

  .mode-tile > :global(:first-child) {
    grid-area: thumb;
  }

  .mode-tile__text {
    grid-area: text;
    display: grid;
    gap: var(--space-0_5);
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

  /* An empty socket until the tile is chosen, then the game's colour with a check. */
  .mode-tile__check {
    grid-area: check;
    display: grid;
    width: var(--space-6);
    height: var(--space-6);
    border-radius: var(--pill-radius);
    background: var(--color-fill-active);
  }

  .mode-tile__check-mark {
    display: grid;
    place-items: center;
    border-radius: inherit;
    background: var(--mode-color);
    color: var(--color-face);
  }

  .mode-tile__check-mark :global(svg) {
    width: var(--space-3_5);
    height: var(--space-3_5);
  }

  @media (prefers-reduced-motion: reduce) {
    .mode-tile:active {
      transform: none;
    }
  }

  @media (max-width: 639px) {
    .mode-tiles {
      --mode-mark-size: var(--space-12);
      grid-template-columns: 1fr;
      gap: var(--space-2);
    }

    .mode-tile {
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: "thumb text check";
      align-items: center;
      padding: var(--space-3) var(--space-4) var(--space-3) var(--space-3);
    }
  }
</style>
