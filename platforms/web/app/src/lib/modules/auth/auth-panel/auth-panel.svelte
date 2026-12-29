<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    title: string;
    subtitle: string;
    children: Snippet;
    meta?: Snippet;
  };
  let { title, subtitle, children, meta }: Props = $props();
</script>

<section class="auth-panel">
  <header class="auth-panel__head">
    <h2 class="auth-panel__title">{title}</h2>
    <p class="auth-panel__copy">{subtitle}</p>
  </header>

  {@render children()}

  {#if meta}
    <div class="auth-panel__meta">{@render meta()}</div>
  {/if}
</section>

<style>
  .auth-panel {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    width: 100%;
  }

  .auth-panel__head {
    display: flex;
    flex-direction: column;
    gap: var(--space-1_5);
  }

  .auth-panel__title {
    margin: 0;
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    letter-spacing: var(--text-title-2--letter-spacing);
  }

  .auth-panel__copy {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .auth-panel__meta {
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
  }

  .auth-panel__meta :global(a) {
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
  }

  .auth-panel :global(.auth-panel__form) {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .auth-panel :global(.auth-panel__field) {
    display: flex;
    flex-direction: column;
    gap: var(--space-1_5);
  }

  .auth-panel :global(.auth-panel__error) {
    margin: 0;
    color: var(--color-danger-text);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
  }

  .auth-panel :global(.auth-panel__error--banner) {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2_5) var(--space-3);
    font-size: var(--text-body);
    background: var(--color-danger-soft);
    border-radius: var(--control-radius);
  }

  .auth-panel :global(.auth-panel__error--banner svg) {
    flex: none;
    width: 1rem;
    height: 1rem;
  }

  .auth-panel :global(.auth-panel__helper) {
    margin: 0;
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }
</style>
