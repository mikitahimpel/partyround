<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    as?: "h1" | "h2";
    size?: "hero" | "section";
    class?: string;
    children: Snippet;
  };
  let { as: tag = "h1", size = "hero", class: className = "", children }: Props = $props();
</script>

<svelte:element this={tag} class="display-title display-title--{size} {className}">
  {@render children()}
</svelte:element>

<style>
  .display-title {
    max-width: 16ch;
    margin: 0;
    color: var(--color-foreground);
    font-weight: var(--text-display--font-weight);
    overflow-wrap: break-word;
    text-wrap: balance;
  }

  .display-title--hero {
    font-size: clamp(2.5rem, 4.6vw, 4.25rem);
    line-height: 1.02;
    letter-spacing: -0.038em;
  }

  .display-title--section {
    font-size: clamp(1.875rem, 3vw, 2.75rem);
    line-height: 1.08;
    letter-spacing: -0.032em;
  }
</style>
