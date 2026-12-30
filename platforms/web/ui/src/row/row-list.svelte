<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    /** Names the list for screen readers when the heading above does not. */
    label?: string;
    class?: string;
    children: Snippet;
  };

  let { label, class: className, children }: Props = $props();
</script>

<!-- Rows stacked on their own rhythm: no gaps, no dividers. -->
<ul class={["row-list", className]} aria-label={label} data-slot="row-list">
  {@render children()}
</ul>

<style>
  .row-list {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
