<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    labelledby?: string;
    label?: string;
    children: Snippet;
  };
  let { class: className = "", labelledby, label, children }: Props = $props();
</script>

<section class="public-section {className}" aria-labelledby={labelledby} aria-label={label}>
  {@render children()}
</section>

<style>
  .public-section {
    width: min(100%, var(--public-content-width));
    margin-inline: auto;
    padding-inline: var(--public-gutter);
  }
</style>
