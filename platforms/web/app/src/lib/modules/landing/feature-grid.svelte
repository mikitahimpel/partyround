<script lang="ts">
  import type { Snippet } from "svelte";
  import { PublicSection } from "$lib/components/layout";

  type Props = {
    label?: string;
    children: Snippet;
  };

  let { label, children }: Props = $props();
</script>

<PublicSection class="feature-grid" {label}>
  {@render children()}
</PublicSection>

<style>
  :global(.feature-grid) {
    display: grid;
    gap: var(--space-4);
    margin-bottom: var(--public-section-gap);
  }

  @media (min-width: 768px) {
    :global(.feature-grid) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
