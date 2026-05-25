<script lang="ts">
  import type { Snippet } from "svelte";
  import { DisplayCopy, PublicKicker, PublicPanel } from "$lib/components/layout";
  import { SceneCard } from "$lib/modules/landing";

  type Props = {
    kicker: string;
    kickerVariant?: "default" | "cyan" | "yellow";
    title: string;
    subtitle?: string;
    hideSubtitleOnMobile?: boolean;
    sceneSrc: string;
    panel: Snippet;
    sceneChip?: Snippet;
    footer?: Snippet;
  };

  let {
    kicker,
    kickerVariant = "default",
    title,
    subtitle,
    hideSubtitleOnMobile = false,
    sceneSrc,
    panel,
    sceneChip,
    footer,
  }: Props = $props();
</script>

<section class="auth-hero">
  <div class="auth-hero__copy" class:auth-hero__copy--hide-subtitle-mobile={hideSubtitleOnMobile}>
    <PublicKicker variant={kickerVariant}>{kicker}</PublicKicker>
    <h1 class="auth-hero__title">{title}</h1>
    {#if subtitle}
      <DisplayCopy>{subtitle}</DisplayCopy>
    {/if}

    <PublicPanel class="auth-hero__panel">
      {@render panel()}
    </PublicPanel>

    {#if footer}
      {@render footer()}
    {/if}
  </div>

  <div class="auth-hero__art auth-hero__art--desktop">
    <SceneCard src={sceneSrc} class="auth-hero__scene">
      {#if sceneChip}
        {@render sceneChip()}
      {/if}
    </SceneCard>
  </div>

  <div class="auth-hero__art auth-hero__art--mobile">
    <SceneCard src={sceneSrc} class="auth-hero__scene" compact />
  </div>
</section>

<style>
  .auth-hero {
    position: relative;
    z-index: 10;
    flex: 1;
    display: grid;
    align-content: center;
    align-items: center;
    width: min(100%, 78rem);
    margin-inline: auto;
    gap: clamp(2.5rem, 5vw, 5rem);
    padding: clamp(1.5rem, 4vw, 3rem) clamp(1.5rem, 5vw, 3rem) clamp(2rem, 5vw, 4rem);
  }

  @media (min-width: 1024px) {
    .auth-hero {
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    }
  }

  @media (max-width: 640px) {
    .auth-hero {
      gap: 1rem;
      padding: 0.75rem 1.25rem 1rem;
    }
  }

  .auth-hero__copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-5);
    min-width: 0;
  }

  .auth-hero__title {
    margin: 0;
    max-width: 14ch;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.5rem, 5vw, 4rem);
    font-weight: 680;
    line-height: 0.96;
    letter-spacing: 0;
    color: #08080a;
    text-wrap: balance;
  }

  :global(.auth-hero__panel) {
    width: 100%;
    max-width: 30rem;
    padding: clamp(1.25rem, 2.5vw, 1.85rem);
  }

  :global(.auth-hero__panel .auth-panel) {
    gap: 1.15rem;
  }

  :global(.auth-hero__panel .auth-panel__head),
  :global(.auth-hero__panel .auth-panel__meta) {
    display: none;
  }

  .auth-hero__art--desktop {
    display: none;
  }

  @media (min-width: 1024px) {
    .auth-hero__art--desktop {
      display: block;
      width: 100%;
    }
  }

  .auth-hero__art--mobile {
    order: -1;
    width: 100%;
  }

  @media (max-width: 480px) {
    .auth-hero__art--mobile {
      display: none;
    }
  }

  @media (min-width: 1024px) {
    .auth-hero__art--mobile {
      display: none;
    }
  }

  :global(.auth-hero__scene) {
    width: 100%;
    justify-self: stretch;
  }

  @media (max-width: 640px) {
    .auth-hero__copy {
      gap: 0.65rem;
    }

    .auth-hero__title {
      font-size: 2rem;
      line-height: 1;
    }

    .auth-hero__copy :global(.display-copy) {
      font-size: 0.95rem;
      line-height: 1.35;
    }

    .auth-hero__copy--hide-subtitle-mobile :global(.display-copy) {
      display: none;
    }

    :global(.auth-hero__panel) {
      padding: 1rem 1.1rem;
    }
  }
</style>
