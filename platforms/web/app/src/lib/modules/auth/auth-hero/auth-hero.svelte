<script lang="ts">
  import type { Snippet } from "svelte";
  import { DisplayCopy, PublicKicker, PublicPanel } from "$lib/components/layout";
  import { SceneCard } from "$lib/modules/landing";

  type Props = {
    kicker: string;
    title: string;
    subtitle?: string;
    sceneSrc: string;
    panel: Snippet;
    sceneChip?: Snippet;
    footer?: Snippet;
  };

  let { kicker, title, subtitle, sceneSrc, panel, sceneChip, footer }: Props = $props();

  // scripts/build-props.sh writes a WebP beside every prop PNG.
  const sceneWebp = $derived(sceneSrc.replace(/\.png$/, ".webp"));
</script>

<section class="auth-hero">
  <div class="auth-hero__copy">
    <PublicKicker>{kicker}</PublicKicker>
    <h1 class="auth-hero__title">{title}</h1>
    {#if subtitle}
      <DisplayCopy class="auth-hero__subtitle">{subtitle}</DisplayCopy>
    {/if}

    <PublicPanel class="auth-hero__panel">
      {@render panel()}
    </PublicPanel>

    {#if footer}
      {@render footer()}
    {/if}
  </div>

  <div class="auth-hero__art">
    {#if sceneChip}
      <SceneCard src={sceneSrc} webpSrc={sceneWebp} loading="eager" object>
        {@render sceneChip()}
      </SceneCard>
    {:else}
      <SceneCard src={sceneSrc} webpSrc={sceneWebp} loading="eager" object />
    {/if}
  </div>
</section>

<style>
  .auth-hero {
    display: grid;
    flex: 1;
    align-items: center;
    gap: var(--space-16);
    width: min(100%, var(--public-content-width));
    margin-inline: auto;
    padding: var(--space-10) var(--public-gutter);
  }

  @media (min-width: 1024px) {
    .auth-hero {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
  }

  .auth-hero__copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-4);
    width: 100%;
    max-width: 28rem;
  }

  .auth-hero__title {
    margin: 0;
    font-size: clamp(2rem, 3.4vw, 2.75rem);
    font-weight: var(--text-display--font-weight);
    line-height: 1.08;
    letter-spacing: -0.032em;
    text-wrap: balance;
  }

  .auth-hero__copy :global(.auth-hero__subtitle) {
    font-size: var(--text-body-lg);
  }

  :global(.auth-hero__panel) {
    width: 100%;
    margin-block: var(--space-2);
    padding: var(--card-padding);
  }

  :global(.auth-hero__panel .auth-panel__head),
  :global(.auth-hero__panel .auth-panel__meta) {
    display: none;
  }

  .auth-hero__art {
    display: none;
  }

  @media (min-width: 1024px) {
    .auth-hero__art {
      display: block;
    }
  }

  @media (max-width: 479px) {
    .auth-hero {
      align-items: start;
      padding-top: var(--space-8);
    }
  }
</style>
