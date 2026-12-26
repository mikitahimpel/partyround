<script lang="ts">
  import { BrandLockup } from "$lib/components/layout";

  type Props = { title: string; body?: string; busy?: boolean };
  let { title, body, busy = false }: Props = $props();
</script>

<section class="notice" aria-live="polite" aria-busy={busy}>
  <BrandLockup />
  <h1>{title}</h1>
  {#if body}
    <p>{body}</p>
  {/if}
  {#if busy}
    <span class="notice__pulse" aria-hidden="true"></span>
  {/if}
</section>

<style>
  .notice {
    place-self: center;
    display: grid;
    justify-items: center;
    gap: var(--space-5);
    max-width: 36em;
    padding: var(--space-8);
    text-align: center;
  }

  h1 {
    margin: 0;
    font-size: 2.25em;
    font-weight: 650;
    letter-spacing: -0.02em;
  }

  p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: 1.15em;
    line-height: 1.5;
  }

  .notice__pulse {
    width: 0.6em;
    height: 0.6em;
    border-radius: var(--radius-full);
    background: var(--color-accent);
    animation: notice-pulse 1.4s var(--ease-in-out) infinite;
  }

  @keyframes notice-pulse {
    50% {
      opacity: 0.25;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .notice__pulse {
      animation: none;
    }
  }
</style>
