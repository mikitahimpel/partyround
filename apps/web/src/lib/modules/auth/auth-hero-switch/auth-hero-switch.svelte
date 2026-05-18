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
    font-size: 0.875rem;
    line-height: 1.4;
    color: rgba(16, 16, 20, 0.6);
    text-wrap: pretty;
  }

  .auth-hero-switch :global(a) {
    color: #101014;
    font-weight: 600;
    text-decoration: none;
    text-underline-offset: 4px;
    white-space: nowrap;
  }

  .auth-hero-switch :global(a:hover) {
    text-decoration: underline;
  }
</style>
