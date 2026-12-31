<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };

  let { class: className, children }: Props = $props();
</script>

<!-- Every page under /app sits in this one column, the header's: one width, one gutter, one top
     inset and one bottom inset that clears the home indicator, so moving between pages never
     moves the title. A form lays its cards out inside it (full width, or two columns on a wide
     screen); it never narrows the column. A page that ends in an ActionBar lets the bar's own
     padding be its bottom inset. -->
<div class="app-page {className ?? ''}" data-slot="app-page">{@render children()}</div>

<style>
  .app-page {
    display: grid;
    align-content: start;
    gap: var(--page-gap);
    width: min(100%, calc(var(--page-width) + 2 * var(--page-gutter)));
    margin-inline: auto;
    padding: var(--page-top) var(--page-gutter) var(--page-bottom);
  }

  .app-page:has(:global([data-slot="action-bar"])) {
    padding-bottom: 0;
  }
</style>
