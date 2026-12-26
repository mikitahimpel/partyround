<script lang="ts">
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

<!-- A TV is watched in a dim room: the display keeps the dark theme whatever the site uses. -->
<div class="display-shell" data-theme="dark">
  {@render children()}
</div>

<style>
  .display-shell {
    min-height: 100svh;
    display: grid;
    color: var(--color-foreground);
    background: var(--color-background);
    font-size: clamp(1rem, 1.1vw, 1.5rem);
    overflow: hidden;
  }
</style>
