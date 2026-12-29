<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import {
    BUILT_IN_DECKS,
    summarizeDeck,
    type Deck,
    type DeckLocale,
    type DeckSummary,
  } from "@partyround/game-signal";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import * as m from "$lib/paraglide/messages";
  import { deckLanguage, deckTitle } from "./deck-title";

  type Props = {
    selected: DeckSummary;
    locale: DeckLocale;
    disabled: boolean;
    onLocaleChange: (locale: DeckLocale) => void;
    onPick: (deck: Deck) => void;
  };

  let { selected, locale, disabled, onLocaleChange, onPick }: Props = $props();

  const LOCALES: ReadonlyArray<DeckLocale> = ["en", "ru"];

  const localeOptions = LOCALES.map((value) => ({ value, label: deckLanguage(value) }));
  const decks = $derived(BUILT_IN_DECKS[locale]);

  const isLocale = (value: string): value is DeckLocale =>
    LOCALES.some((candidate) => candidate === value);

  function changeLocale(value: string) {
    if (isLocale(value)) onLocaleChange(value);
  }
</script>

<div class="deck-picker">
  <div class="deck-picker__head">
    <h3>{m.game_signal_setup_decks_title()}</h3>
    <SegmentedControl
      size="sm"
      options={localeOptions}
      value={locale}
      label={m.game_signal_setup_language_label()}
      onValueChange={changeLocale}
    />
  </div>
  <div class="deck-picker__list" role="radiogroup" aria-label={m.game_signal_setup_decks_title()}>
    {#each decks as deck (deck.id)}
      {const isSelected = $derived(deck.id === selected.id)}
      <button
        type="button"
        role="radio"
        aria-checked={isSelected}
        class={["deck", isSelected && "is-selected"]}
        {disabled}
        onclick={() => onPick(deck)}
      >
        <span class="deck__cover" aria-hidden="true">
          {#each deck.candidates.slice(0, 3) as word (word)}
            <span>{word}</span>
          {/each}
        </span>
        <span class="deck__title">{deckTitle(summarizeDeck(deck))}</span>
        <span class="deck__meta">
          {m.game_signal_setup_deck_size({ count: deck.candidates.length })}
        </span>
        {#if isSelected}
          <span class="deck__check"><Check /></span>
        {/if}
      </button>
    {/each}
  </div>
</div>

<style>
  .deck-picker {
    display: grid;
    gap: var(--space-3);
  }

  .deck-picker__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  h3 {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
  }

  .deck-picker__list {
    display: grid;
    gap: var(--space-3);
  }

  @media (min-width: 560px) {
    .deck-picker__list {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .deck {
    position: relative;
    display: grid;
    gap: var(--space-1);
    padding: var(--space-2) var(--space-2) var(--space-3);
    color: var(--color-foreground);
    text-align: left;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
    cursor: pointer;
    transition:
      transform var(--duration-fast) var(--ease-out),
      border-color var(--duration-fast) var(--ease-standard);
  }

  .deck:enabled:active {
    transform: scale(0.98);
  }

  @media (hover: hover) and (pointer: fine) {
    .deck:enabled:hover {
      border-color: var(--color-border-strong);
    }
  }

  .deck:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .deck:disabled {
    cursor: default;
  }

  .deck.is-selected {
    border-color: var(--color-foreground);
    box-shadow: inset 0 0 0 1px var(--color-foreground);
  }

  .deck__cover {
    display: flex;
    flex-wrap: wrap;
    align-content: center;
    gap: var(--space-1);
    min-height: 4.5rem;
    margin-bottom: var(--space-1);
    padding: var(--space-2);
    background: var(--color-surface-sunken);
    border-radius: var(--control-radius);
  }

  .deck__cover span {
    padding: var(--space-0_5) var(--space-2);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    background: var(--color-surface);
    border-radius: var(--badge-radius);
    box-shadow: var(--shadow-xs);
  }

  .deck__title,
  .deck__meta {
    padding-inline: var(--space-1);
  }

  .deck__title {
    font-weight: var(--font-weight-semibold);
  }

  .deck__meta {
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
  }

  .deck__check {
    position: absolute;
    top: var(--space-3);
    right: var(--space-3);
    display: grid;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    color: var(--color-background);
    background: var(--color-foreground);
    border-radius: var(--pill-radius);
  }

  .deck__check :global(svg) {
    width: 0.9rem;
    height: 0.9rem;
  }
</style>
