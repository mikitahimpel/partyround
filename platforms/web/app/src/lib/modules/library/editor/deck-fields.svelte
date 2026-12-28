<script lang="ts">
  import { untrack } from "svelte";
  import { CANDIDATES_PER_ROUND, GRID_SIZE } from "@partyround/game-signal";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import * as m from "$lib/paraglide/messages";
  import type { ImageRef } from "@partyround/schema";
  import {
    type DeckPicture,
    deckPictures,
    distinctCandidates,
    foldWord,
    pictureMap,
  } from "./deck-pictures";
  import ImageSlot from "./image-slot.svelte";
  import { parseWords } from "./quiz-question";
  import WordListInput from "./word-list-input.svelte";

  type Deck = {
    id: string;
    title: string;
    locale: string;
    candidates: Array<string>;
    clues: Array<string>;
    pictures?: Array<DeckPicture>;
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

  // Pictures outlive their word while the author edits it, so retyping a word brings its picture
  // back; the deck itself holds only the pictures of current candidates.
  let kept = $state(untrack(() => pictureMap(content.deck.pictures)));
  const pictured = $derived(distinctCandidates(content.deck.candidates));

  function syncPictures() {
    const pictures = deckPictures(content.deck.candidates, kept);
    if (pictures.length === 0) delete content.deck.pictures;
    else content.deck.pictures = pictures;
  }

  const imageOf = (word: string) => kept.get(foldWord(word));

  function setCandidates(words: Array<string>) {
    content.deck.candidates = words;
    syncPictures();
  }

  function setPicture(word: string, image: ImageRef | undefined) {
    const next = new Map(kept);
    if (image === undefined) next.delete(foldWord(word));
    else next.set(foldWord(word), image);
    kept = next;
    syncPictures();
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
      onWords={setCandidates}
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

  {#if pictured.length > 0}
    <div class="deck__field">
      <span class="deck__heading">{m.library_deck_pictures_label()}</span>
      <p class="deck__hint">{m.library_deck_pictures_hint()}</p>
      <ul class="deck__pictures">
        {#each pictured as word (foldWord(word))}
          <li class={["deck__picture", imageOf(word) !== undefined && "deck__picture--filled"]}>
            <span class="deck__word">{word}</span>
            <ImageSlot
              slot="deck/{foldWord(word)}"
              image={imageOf(word)}
              prompt={word}
              size="compact"
              onChange={(image) => setPicture(word, image)}
            />
          </li>
        {/each}
      </ul>
    </div>
  {/if}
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

  .deck__heading {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }

  .deck__pictures {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .deck__picture {
    display: grid;
    grid-template-columns: minmax(6rem, 10rem) minmax(0, 1fr);
    gap: var(--space-3);
    align-items: center;
    padding-block: var(--space-1);
    border-bottom: 1px solid var(--color-border);
  }

  .deck__picture:last-child {
    border-bottom: none;
  }

  .deck__word {
    overflow-wrap: anywhere;
  }

  /* A picture's alt text and buttons need the row's full width on a phone. */
  @media (max-width: 639px) {
    .deck__picture--filled {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-1);
    }
  }

</style>
