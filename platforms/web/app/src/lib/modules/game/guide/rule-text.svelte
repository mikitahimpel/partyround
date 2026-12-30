<script lang="ts">
  import { textSpans } from "@partyround/game-sdk";

  type Props = { text: string };

  let { text }: Props = $props();

  const spans = $derived(textSpans(text));
</script>

{#each spans as span, index (index)}{#if span.strong}<strong>{span.text}</strong
    >{:else}{span.text}{/if}{/each}
