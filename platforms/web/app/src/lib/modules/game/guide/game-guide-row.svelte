<script lang="ts">
  import { BookOpen, ChevronDown } from "@lucide/svelte";
  import type { GameModeId } from "@partyround/schema";
  import { guideFor } from "@partyround/games";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import GameRulesDialog from "./game-rules-dialog.svelte";
  import GuideRoles from "./guide-roles.svelte";

  type Props = { gameId: GameModeId };

  let { gameId }: Props = $props();

  const guide = $derived(guideFor(gameId, getLocale()));
</script>

<!-- A row beside the lobby's game setup row, in its shape: closed it says what the game is in
     one line; open it says who does what, with the full rules one tap further. -->
<details class="guide-row">
  <summary class="guide-row__summary">
    <span class="guide-row__icon" aria-hidden="true"><BookOpen /></span>
    <span class="guide-row__text">
      <span class="guide-row__title">{m.game_guide_title({ game: guide.title })}</span>
      <span class="guide-row__line">{guide.summary}</span>
    </span>
    <ChevronDown aria-hidden="true" class="guide-row__chevron" />
  </summary>
  <div class="guide-row__body">
    <GuideRoles {guide} />
    <div class="guide-row__more"><GameRulesDialog {gameId} /></div>
  </div>
</details>

<style>
  .guide-row {
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  .guide-row__summary {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--row-height);
    padding: var(--space-3) var(--space-4) var(--space-3) var(--space-3);
    cursor: pointer;
    list-style: none;
    border-radius: var(--card-radius);
  }

  .guide-row__summary::-webkit-details-marker {
    display: none;
  }

  /* The same box as the setup row's game mark, so the two rows line up. */
  .guide-row__icon {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: var(--space-11);
    height: var(--space-11);
    color: var(--color-foreground-muted);
    background: var(--color-fill);
    border-radius: var(--card-nested-radius);
  }

  .guide-row__text {
    display: grid;
    flex: 1;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .guide-row__title {
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
  }

  /* One line closed, so the row keeps the setup row's height; the whole text once open. */
  .guide-row__line {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .guide-row[open] .guide-row__line {
    white-space: normal;
  }

  .guide-row :global(.guide-row__chevron) {
    flex-shrink: 0;
    color: var(--color-foreground-muted);
    transition: transform var(--duration-fast) var(--ease-standard);
  }

  .guide-row[open] :global(.guide-row__chevron) {
    transform: rotate(180deg);
  }

  @media (hover: hover) and (pointer: fine) {
    .guide-row__summary:hover {
      background: var(--color-fill);
    }
  }

  .guide-row__body {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-1) var(--space-4) var(--space-4) var(--space-3);
  }

  .guide-row__more {
    display: flex;
  }

  @media (min-width: 768px) {
    .guide-row__summary {
      gap: var(--space-4);
      padding: var(--space-5) var(--space-6) var(--space-5) var(--space-5);
    }

    .guide-row__body {
      padding: var(--space-1) var(--space-6) var(--space-5) var(--space-5);
    }
  }
</style>
