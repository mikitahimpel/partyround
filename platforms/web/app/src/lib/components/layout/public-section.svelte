<script lang="ts">
  import type { Snippet } from "svelte";
  import { reveal } from "@partyround/ui/motion";

  type Props = {
    class?: string;
    id?: string;
    labelledby?: string;
    label?: string;
    children: Snippet;
  };
  let { class: className = "", id, labelledby, label, children }: Props = $props();
</script>

<!-- A section arrives as it scrolls into view; its pieces marked `data-reveal` follow one
     another. -->
<section
  class="public-section {className}"
  {id}
  aria-labelledby={labelledby}
  aria-label={label}
  {@attach reveal()}
>
  {@render children()}
</section>

<style>
  .public-section {
    width: min(100%, var(--public-content-width));
    margin-inline: auto;
    padding-inline: var(--public-gutter);
  }
</style>
