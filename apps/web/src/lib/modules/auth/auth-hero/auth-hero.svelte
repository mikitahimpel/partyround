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
    min-height: 0;
    display: grid;
    align-content: center;
    align-items: center;
    width: min(100%, 78rem);
    margin-inline: auto;
    gap: clamp(1.5rem, 4vw, 5rem);
    padding-inline: clamp(1.5rem, 5vw, 3rem);
    padding-block: clamp(0.5rem, 2.5dvh, 2.5rem);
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
    gap: clamp(0.6rem, 2dvh, 1.4rem);
    min-width: 0;
    min-height: 0;
  }

  .auth-hero__title {
    margin: 0;
    max-width: 14ch;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.9rem, min(5vw, 6.5dvh), 4rem);
    font-weight: 680;
    line-height: 0.96;
    letter-spacing: 0;
    color: #08080a;
    text-wrap: balance;
  }

  :global(.auth-hero__panel) {
    width: 100%;
    max-width: 30rem;
    padding-inline: clamp(1.25rem, 2.5vw, 1.85rem);
    padding-block: clamp(1rem, 2.4dvh, 1.85rem);
  }

  :global(.auth-hero__panel .auth-panel) {
    gap: clamp(0.85rem, 2dvh, 1.15rem);
  }

  :global(.auth-hero__panel .auth-panel__form) {
    gap: clamp(0.7rem, 1.6dvh, 1rem);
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
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      min-height: 0;
    }

    .auth-hero__art--desktop :global(.auth-hero__scene) {
      width: 100%;
      height: auto;
      max-height: 76dvh;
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
      gap: clamp(0.5rem, 1.6dvh, 0.65rem);
    }

    .auth-hero__title {
      font-size: clamp(1.6rem, min(8vw, 5dvh), 2rem);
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
      padding-inline: 1.1rem;
      padding-block: clamp(0.85rem, 2dvh, 1rem);
    }
  }

  @media (max-height: 520px) and (max-width: 1023px) {
    .auth-hero__art--mobile {
      display: none;
    }

    .auth-hero__title {
      font-size: clamp(1.5rem, 6dvh, 2rem);
    }
  }

  /* Short landscape (e.g. phone turned sideways): the page is wide but very
     short. A single stacked column can't fit the form, so lay the copy out as
     two columns — text on the left, form panel pulled to the right and
     vertically centered — using the spare width instead of overflowing height. */
  @media (max-height: 520px) and (min-width: 700px) {
    .auth-hero__copy {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
      grid-template-rows: auto auto auto 1fr;
      align-items: start;
      column-gap: clamp(1.5rem, 5vw, 4rem);
      row-gap: clamp(0.3rem, 1.2dvh, 0.8rem);
    }

    :global(.auth-hero__panel) {
      grid-column: 2;
      grid-row: 1 / -1;
      align-self: center;
      padding-block: 0.65rem;
    }

    :global(.auth-hero__panel .auth-panel),
    :global(.auth-hero__panel .auth-panel__form) {
      gap: 0.5rem;
    }

    :global(.auth-hero__panel .auth-panel__field) {
      gap: 0.2rem;
    }

    .auth-hero__copy :global(.auth-hero-switch) {
      grid-column: 1;
    }
  }
</style>
