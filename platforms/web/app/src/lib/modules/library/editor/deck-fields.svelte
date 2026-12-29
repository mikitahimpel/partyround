<script lang="ts">
  import { untrack } from "svelte";
  import { CANDIDATES_PER_ROUND, GRID_SIZE } from "@partyround/game-signal";
  import { Input } from "@partyround/ui/input";
  import { Field } from "@partyround/ui/field";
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
  <Field id="deck-title" label={m.library_deck_title_label()}>
    {#snippet children(attributes)}
      <Input
        {...attributes}
        value={content.deck.title}
        placeholder={m.library_deck_title_placeholder()}
        oninput={(event) => setTitle(event.currentTarget.value)}
      />
    {/snippet}
  </Field>

  <Field
    id="deck-candidates"
    label={m.library_deck_candidates_label()}
    help={m.library_deck_candidates_hint()}
  >
    {#snippet trailing()}
      {m.library_deck_count({
        count: content.deck.candidates.length,
        minimum: CANDIDATES_PER_ROUND,
      })}
    {/snippet}
    {#snippet children(attributes)}
      <WordListInput
        {...attributes}
        rows={5}
        separator={"\n"}
        words={content.deck.candidates}
        parse={parseWords}
        onWords={setCandidates}
      />
    {/snippet}
  </Field>

  <Field id="deck-clues" label={m.library_deck_clues_label()} help={m.library_deck_clues_hint()}>
    {#snippet trailing()}
      {m.library_deck_count({ count: content.deck.clues.length, minimum: GRID_SIZE })}
    {/snippet}
    {#snippet children(attributes)}
      <WordListInput
        {...attributes}
        rows={7}
        separator={"\n"}
        words={content.deck.clues}
        parse={parseWords}
        onWords={(words) => (content.deck.clues = words)}
      />
    {/snippet}
  </Field>

  {#if pictured.length > 0}
    <Field
      id="deck-pictures"
      kind="group"
      label={m.library_deck_pictures_label()}
      help={m.library_deck_pictures_hint()}
    >
      {#snippet children()}
        <ul class="deck__pictures" aria-labelledby="deck-pictures-label">
          {#each pictured as word (foldWord(word))}
            <li class={["deck__picture", imageOf(word) !== undefined && "deck__picture--filled"]}>
              <span class="deck__word">{word}</span>
              <ImageSlot
                uploadKey="deck/{foldWord(word)}"
                image={imageOf(word)}
                prompt={word}
                size="compact"
                onChange={(image) => setPicture(word, image)}
              />
            </li>
          {/each}
        </ul>
      {/snippet}
    </Field>
  {/if}
</div>

<style>
  .deck {
    display: grid;
    gap: var(--form-gap);
  }

  .deck__pictures {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .deck__picture {
    display: grid;
    grid-template-columns: minmax(6rem, 10rem) minmax(0, 1fr);
    gap: var(--space-3);
    align-items: center;
    padding-block: var(--space-2);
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
