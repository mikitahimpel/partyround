<script lang="ts">
  import type { SignalPackContent } from "@partyround/game-signal";
  import * as m from "$lib/paraglide/messages";

  type Props = { content: SignalPackContent };

  let { content }: Props = $props();
</script>

<div class="deck">
  <section class="deck__group">
    <h3 class="deck__label">
      {m.library_deck_candidates_label()} <span class="deck__count">{content.deck.candidates.length}</span>
    </h3>
    <p class="deck__hint">{m.library_plan_candidates_hint()}</p>
    <ul class="deck__words deck__words--candidates">
      {#each content.deck.candidates as word (word)}<li>{word}</li>{/each}
    </ul>
  </section>
  <section class="deck__group">
    <h3 class="deck__label">
      {m.library_deck_clues_label()} <span class="deck__count">{content.deck.clues.length}</span>
    </h3>
    <p class="deck__hint">{m.library_plan_clues_hint()}</p>
    <ul class="deck__words">
      {#each content.deck.clues as word (word)}<li>{word}</li>{/each}
    </ul>
  </section>
</div>

<style>
  .deck {
    display: grid;
    gap: var(--space-5);
  }

  .deck__group {
    display: grid;
    gap: var(--space-2);
  }

  .deck__label {
    margin: 0;
    font-size: var(--text-callout);
    font-weight: var(--font-weight-semibold);
  }

  .deck__count {
    color: var(--color-foreground-muted);
    font-weight: var(--font-weight-regular);
    font-variant-numeric: tabular-nums;
  }

  .deck__hint {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .deck__words {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1_5);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .deck__words li {
    padding: var(--space-1) var(--space-2);
    font-size: var(--text-callout);
    background: var(--color-fill);
    border-radius: var(--control-radius);
  }

  .deck__words--candidates li {
    font-weight: var(--font-weight-medium);
    background: var(--color-surface);
    border: 1px solid var(--color-border-strong);
  }
</style>
