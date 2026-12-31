<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** Names the list for screen readers when the heading above does not. */
    label?: string;
    /** One line per row, at a control's height: standings, answers, a short list of names. */
    compact?: boolean;
    class?: string;
    children: Snippet;
  };

  let { label, compact = false, class: className, children }: Props = $props();
</script>

<!-- Rows stacked on their own rhythm: no gaps, no dividers. -->
<ul
  class={["row-list", compact && "is-compact", className]}
  aria-label={label}
  data-slot="row-list"
>
  {@render children()}
</ul>

<style>
  .row-list {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row-list.is-compact {
    --row-height: var(--control-height-lg);
  }

  /* A row is taller than its content, so a card that ends on rows would read deeper at the
     bottom than at the top: the last list gives the card back its rows' slack. */
  :global(.section__body:not([data-body="list"])) > .row-list:last-child {
    margin-bottom: calc((var(--control-height-md) - var(--row-height)) / 2);
  }
</style>
