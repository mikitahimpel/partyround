<script lang="ts">
  import { CANDIDATES_PER_ROUND, GRID_SIZE } from "@partyround/game-signal";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import * as m from "$lib/paraglide/messages";
  import { parseWords } from "./quiz-question";
  import WordListInput from "./word-list-input.svelte";

  type Deck = {
    id: string;
    title: string;
    locale: string;
    candidates: Array<string>;
    clues: Array<string>;
  };
  type Props = { content: { deck: Deck }; language: string };

  let { content = $bindable(), language }: Props = $props();

  // The deck keeps the pack's language; its id follows the title so authors never type one.
  $effect(() => {
    content.deck.locale = language;
  });

  const slugOf = (title: string) =>
    title
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 64) || "my-deck";

  function setTitle(value: string) {
    content.deck.title = value;
    content.deck.id = slugOf(value);
  }
</script>

<div class="deck">
  <div class="deck__field">
    <Label for="deck-title">{m.library_deck_title_label()}</Label>
    <Input
      id="deck-title"
      value={content.deck.title}
      placeholder={m.library_deck_title_placeholder()}
      oninput={(event) => setTitle(event.currentTarget.value)}
    />
  </div>

  <div class="deck__field">
    <div class="deck__label">
      <Label for="deck-candidates">{m.library_deck_candidates_label()}</Label>
      <span class="deck__count">
        {m.library_deck_count({ count: content.deck.candidates.length, minimum: CANDIDATES_PER_ROUND })}
      </span>
    </div>
    <p class="deck__hint">{m.library_deck_candidates_hint()}</p>
    <WordListInput
      id="deck-candidates"
      rows={5}
      separator={"\n"}
      words={content.deck.candidates}
      parse={parseWords}
      onWords={(words) => (content.deck.candidates = words)}
    />
  </div>

  <div class="deck__field">
    <div class="deck__label">
      <Label for="deck-clues">{m.library_deck_clues_label()}</Label>
      <span class="deck__count">
        {m.library_deck_count({ count: content.deck.clues.length, minimum: GRID_SIZE })}
      </span>
    </div>
    <p class="deck__hint">{m.library_deck_clues_hint()}</p>
    <WordListInput
      id="deck-clues"
      rows={7}
      separator={"\n"}
      words={content.deck.clues}
      parse={parseWords}
      onWords={(words) => (content.deck.clues = words)}
    />
  </div>
</div>

<style>
  .deck,
  .deck__field {
    display: grid;
    gap: var(--space-4);
  }

  .deck__field {
    gap: var(--space-2);
  }

  .deck__label {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .deck__count {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-variant-numeric: tabular-nums;
  }

  .deck__hint {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

</style>
