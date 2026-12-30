<script lang="ts">
  import type { Snippet } from "svelte";
  import { PublicKicker, PublicSection } from "$lib/components/layout";

  type Props = {
    kicker: string;
    title: string;
    copy?: string;
    artSrc?: string;
    artWebpSrc?: string;
    artWidth?: number | string;
    artHeight?: number | string;
    actions: Snippet;
  };

  let { kicker, title, copy, artSrc, artWebpSrc, artWidth, artHeight, actions }: Props = $props();
</script>

<PublicSection class="cta-band" labelledby="cta-band-title">
  <div class="cta-band__card" data-reveal>
    <div class="cta-band__copy">
      <PublicKicker>{kicker}</PublicKicker>
      <h2 id="cta-band-title">{title}</h2>
      {#if copy}
        <p>{copy}</p>
      {/if}
      <div class="cta-band__actions">
        {@render actions()}
      </div>
    </div>
    {#if artSrc}
      <div class="cta-band__art" aria-hidden="true">
        <picture>
          {#if artWebpSrc}
            <source srcset={artWebpSrc} type="image/webp" />
          {/if}
          <img
            src={artSrc}
            alt=""
            width={artWidth}
            height={artHeight}
            loading="lazy"
            decoding="async"
          />
        </picture>
      </div>
    {/if}
  </div>
</PublicSection>

<style>
  /* The corner grows with the padding, so text never sits closer to the curve than its radius. */
  .cta-band__card {
    display: grid;
    align-items: center;
    gap: var(--space-8);
    overflow: hidden;
    padding: clamp(var(--card-padding), 5vw, var(--space-12));
    background: var(--color-surface-raised);
    border-radius: clamp(var(--card-radius), 5vw, var(--card-radius-hero));
    box-shadow: var(--card-elevation-hero);
  }

  @media (min-width: 900px) {
    .cta-band__card {
      grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
      gap: var(--space-12);
    }
  }

  .cta-band__copy {
    display: grid;
    justify-items: start;
    gap: var(--space-4);
  }

  h2 {
    max-width: 20ch;
    margin: 0;
    font-size: clamp(1.75rem, 3vw, 2.5rem);
    font-weight: var(--text-display--font-weight);
    line-height: 1.1;
    letter-spacing: -0.03em;
    text-wrap: balance;
  }

  p {
    max-width: 40ch;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body-lg);
    line-height: var(--leading-relaxed);
  }

  .cta-band__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-top: var(--space-2);
  }

  /* The prop stands on the card itself, as the props do in the other sections; it is a
     cut-out, so it needs no box of its own. */
  .cta-band__art {
    display: none;
  }

  @media (min-width: 900px) {
    .cta-band__art {
      display: grid;
      place-items: center;
    }
  }

  .cta-band__art img {
    display: block;
    width: 100%;
    max-width: 22rem;
    height: auto;
  }
</style>
