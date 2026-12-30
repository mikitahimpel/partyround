<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    label?: string;
    children: Snippet;
  };

  let { label, children }: Props = $props();
</script>

<section class="action-card" aria-label={label}>
  {@render children()}
</section>

<style>
  .action-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-width: 0;
    padding: var(--card-padding);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    box-shadow: var(--shadow-sm);
  }

  @media (max-width: 639px) {
    .action-card {
      padding: var(--card-padding);
    }
  }
</style>
