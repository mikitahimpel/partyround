<script lang="ts">
  import type { Snippet } from "svelte";
  import { ArrowLeft } from "@lucide/svelte";

  type Props = {
    eyebrow: string;
    title: string;
    subtitle?: string;
    backHref?: string;
    backLabel?: string;
    actions?: Snippet;
  };

  let { eyebrow, title, subtitle, backHref, backLabel, actions }: Props = $props();
</script>

<header class="page-header">
  {#if backHref}
    <a class="page-header__back" href={backHref} aria-label={backLabel}>
      <ArrowLeft strokeWidth={1.75} aria-hidden="true" />
    </a>
  {/if}
  <div class="page-header__text">
    <span class="page-header__eyebrow">{eyebrow}</span>
    <h1 class="page-header__title">{title}</h1>
    {#if subtitle}<p class="page-header__subtitle">{subtitle}</p>{/if}
  </div>
  {#if actions}<div class="page-header__actions">{@render actions()}</div>{/if}
</header>

<style>
  .page-header {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-4);
    align-items: flex-end;
  }

  .page-header__back {
    display: grid;
    place-items: center;
    width: var(--space-10);
    height: var(--space-10);
    color: var(--color-foreground);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-full);
    transition: background-color var(--duration-fast) var(--ease-standard);
  }

  @media (hover: hover) and (pointer: fine) {
    .page-header__back:hover {
      background: var(--color-surface-raised);
    }
  }

  .page-header__back :global(svg) {
    width: var(--space-5);
    height: var(--space-5);
  }

  .page-header__text {
    display: grid;
    flex: 1 1 18rem;
    gap: var(--space-1);
    min-width: 0;
  }

  .page-header__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .page-header__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
  }

  .page-header__subtitle {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .page-header__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
