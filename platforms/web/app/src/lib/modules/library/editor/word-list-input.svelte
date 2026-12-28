<script lang="ts">
  import { untrack } from "svelte";

  // Edits a list as free text: the text stays as typed, and only the parsed words flow out, so a
  // trailing comma or newline is not swallowed mid-word.
  type Props = {
    id?: string;
    words: ReadonlyArray<string>;
    parse: (text: string) => Array<string>;
    separator: string;
    rows?: number;
    placeholder?: string;
    label?: string;
    onWords: (words: Array<string>) => void;
  };

  let { id, words, parse, separator, rows = 1, placeholder, label, onWords }: Props = $props();

  let text = $state(untrack(() => words.join(separator)));
</script>

{#if rows === 1}
  <input
    {id}
    class="word-list"
    {placeholder}
    aria-label={label}
    bind:value={text}
    oninput={() => onWords(parse(text))}
  />
{:else}
  <textarea
    {id}
    class="word-list"
    {rows}
    {placeholder}
    aria-label={label}
    bind:value={text}
    oninput={() => onWords(parse(text))}
  ></textarea>
{/if}

<style>
  .word-list {
    width: 100%;
    min-height: var(--space-10);
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font: inherit;
    background: var(--color-background);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    resize: vertical;
  }
</style>
