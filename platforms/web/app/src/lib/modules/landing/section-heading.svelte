<script lang="ts">
  import type { Snippet } from "svelte";
  import { DisplayTitle, PublicKicker } from "$lib/components/layout";

  type Props = {
    id?: string;
    kicker: string;
    title?: string;
    copy?: Snippet;
  };

  let { id, kicker, title, copy }: Props = $props();
</script>

<header class="section-heading" data-reveal>
  <PublicKicker>{kicker}</PublicKicker>
  {#if title}
    <DisplayTitle as="h2" size="section">
      <span {id}>{title}</span>
    </DisplayTitle>
  {/if}
  {#if copy}
    <p class="section-heading__copy">{@render copy()}</p>
  {/if}
</header>

<style>
  .section-heading {
    display: grid;
    justify-items: start;
    gap: var(--space-3);
    max-width: 40rem;
  }

  .section-heading__copy {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body-lg);
    line-height: var(--leading-relaxed);
    text-wrap: pretty;
  }

  .section-heading__copy :global(a) {
    color: var(--color-foreground);
    text-decoration: underline;
    text-decoration-color: var(--color-border-strong);
    text-underline-offset: 3px;
  }
</style>
