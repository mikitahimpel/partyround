<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    label: string;
    children: Snippet;
  };

  let { label, children }: Props = $props();
</script>

<div class="specimen">
  <span class="specimen__label">{label}</span>
  <div class="specimen__body">{@render children()}</div>
</div>

<style>
  .specimen {
    display: grid;
    grid-template-columns: 9rem minmax(0, 1fr);
    gap: var(--space-4);
    align-items: center;
    padding: var(--space-4) 0;
    border-bottom: 1px solid var(--color-border);
  }
  .specimen__label {
    color: var(--color-foreground-subtle);
    font-size: var(--text-caption);
    font-weight: var(--text-caption--font-weight);
  }
  .specimen__body {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
  }
  @media (max-width: 640px) {
    .specimen {
      grid-template-columns: 1fr;
      gap: var(--space-2);
    }
  }
</style>
