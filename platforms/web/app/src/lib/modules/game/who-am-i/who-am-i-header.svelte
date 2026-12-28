<script lang="ts">
  type Props = {
    eyebrow: string;
    title: string;
    detail: string;
    progress?: string;
  };

  let { eyebrow, title, detail, progress }: Props = $props();
</script>

<header class="who-header">
  <p class="who-header__eyebrow">
    <span>{eyebrow}</span>
    {#if progress}
      <span class="who-header__sep" aria-hidden="true">·</span>
      <span class="who-header__progress" aria-live="polite">{progress}</span>
    {/if}
  </p>
  <h2 class="who-header__title">{title}</h2>
  <p class="who-header__detail">{detail}</p>
</header>

<style>
  .who-header {
    display: flex;
    flex-direction: column;
    gap: var(--space-1_5);
    min-width: 0;
  }

  .who-header__eyebrow {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1_5);
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
    font-variant-numeric: tabular-nums;
  }

  .who-header__sep {
    color: var(--color-foreground-subtle);
  }

  .who-header__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
    text-wrap: balance;
    overflow-wrap: break-word;
  }

  .who-header__detail {
    max-width: 52ch;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
</style>
