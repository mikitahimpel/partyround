<script lang="ts">
  import { untrack } from "svelte";
  import { Input } from "@partyround/ui/input";
  import { Textarea } from "@partyround/ui/textarea";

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
    "aria-describedby"?: string;
    "aria-invalid"?: "true";
    onWords: (words: Array<string>) => void;
  };

  let {
    id,
    words,
    parse,
    separator,
    rows = 1,
    placeholder,
    label,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    onWords,
  }: Props = $props();

  let text = $state(untrack(() => words.join(separator)));
</script>

{#if rows === 1}
  <Input
    {id}
    {placeholder}
    aria-label={label}
    aria-describedby={describedBy}
    aria-invalid={invalid}
    bind:value={text}
    oninput={() => onWords(parse(text))}
  />
{:else}
  <Textarea
    {id}
    {rows}
    {placeholder}
    aria-label={label}
    aria-describedby={describedBy}
    aria-invalid={invalid}
    bind:value={text}
    oninput={() => onWords(parse(text))}
  />
{/if}
