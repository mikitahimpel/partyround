<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };
  let { class: className = "", children }: Props = $props();
</script>

<p class="display-copy {className}">{@render children()}</p>

<style>
  .display-copy {
    max-width: 34rem;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-lg);
    line-height: var(--leading-relaxed);
    letter-spacing: var(--text-body-lg--letter-spacing);
    text-wrap: pretty;
  }

  @media (max-width: 640px) {
    .display-copy {
      font-size: var(--text-body-lg);
    }
  }
</style>
