<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    children: Snippet;
  };
  let { children }: Props = $props();
</script>

<nav class="public-nav">
  {@render children()}
</nav>

<style>
  .public-nav {
    position: relative;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: min(100%, 78rem);
    margin-inline: auto;
    padding: 1.25rem clamp(1.5rem, 5vw, 3rem);
  }

  @media (max-width: 640px) {
    .public-nav {
      padding-inline: 1rem;
    }
  }
</style>
