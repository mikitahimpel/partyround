<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** `narrow` is the single column of a form or an editor. */
    width?: "wide" | "narrow";
    class?: string;
    children: Snippet;
  };

  let { width = "wide", class: className, children }: Props = $props();
</script>

<!-- Every page under /app sits in this column: one gutter, one top inset and one bottom inset
     that clears the home indicator. A page that ends in an ActionBar lets the bar's own padding
     be its bottom inset. -->
<div class="app-page {className ?? ''}" data-width={width}>{@render children()}</div>

<style>
  .app-page {
    --page-column: var(--page-width);
    display: grid;
    align-content: start;
    gap: var(--page-gap);
    width: min(100%, calc(var(--page-column) + 2 * var(--page-gutter)));
    margin-inline: auto;
    padding: var(--page-top) var(--page-gutter) var(--page-bottom);
  }

  .app-page[data-width="narrow"] {
    --page-column: var(--page-width-narrow);
  }

  .app-page:has(:global([data-slot="action-bar"])) {
    padding-bottom: 0;
  }
</style>
