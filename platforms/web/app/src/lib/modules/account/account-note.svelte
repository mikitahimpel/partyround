<script lang="ts">
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

<!-- A card's footnote: it starts on the rows' text edge, past their icon column, and takes back
     the last row's slack below its content, so it reads as a note on the rows above it. -->
<p class="account-note">{@render children()}</p>

<style>
  .account-note {
    margin: calc((var(--control-height-md) - var(--row-height)) / 2) 0 0
      calc(var(--row-media-size) + var(--row-gap));
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }
</style>
