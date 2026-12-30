<script lang="ts">
  import type { Component, Snippet } from "svelte";

  type Props = {
    icon: Component;
    title: string;
    children: Snippet;
  };

  let { icon: Icon, title, children }: Props = $props();
</script>

<article class="feature-card">
  <span class="feature-card__icon" aria-hidden="true"><Icon /></span>
  <h3>{title}</h3>
  <p>{@render children()}</p>
</article>

<style>
  .feature-card {
    display: grid;
    align-content: start;
    gap: var(--space-2);
    padding: var(--card-padding);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
  }

  .feature-card__icon {
    display: inline-grid;
    place-items: center;
    width: var(--space-9);
    height: var(--space-9);
    margin-bottom: var(--space-3);
    color: var(--color-accent-text);
    background: var(--color-accent-soft);
    border-radius: var(--control-radius);
  }

  .feature-card__icon :global(svg) {
    width: 1.125rem;
    height: 1.125rem;
  }

  h3 {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--leading-relaxed);
  }

  p :global(a) {
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
    text-decoration: underline;
    text-decoration-color: var(--color-border-strong);
    text-underline-offset: 3px;
  }
</style>
