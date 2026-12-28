<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    title: string;
    description?: string;
    children: Snippet;
  };

  let { title, description, children }: Props = $props();
</script>

<section class="catalog-section">
  <header class="catalog-section__header">
    <h2>{title}</h2>
    {#if description}
      <p>{description}</p>
    {/if}
  </header>
  {@render children()}
</section>

<style>
  .catalog-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    padding: var(--space-10) 0;
    border-top: 1px solid var(--color-border);
  }
  .catalog-section__header {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    max-width: 40rem;
  }
  h2 {
    margin: 0;
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
    letter-spacing: var(--text-title-2--letter-spacing);
  }
  p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
</style>
