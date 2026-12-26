<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    children: Snippet;
  };
  let { children }: Props = $props();
</script>

<p class="auth-hero-switch">{@render children()}</p>

<style>
  .auth-hero-switch {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    text-wrap: pretty;
  }

  .auth-hero-switch :global(a) {
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
    text-decoration: underline;
    text-decoration-color: var(--color-border-strong);
    text-underline-offset: 3px;
  }
</style>
