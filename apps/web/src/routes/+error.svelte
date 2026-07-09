<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { page } from "$app/state";
  import {
    BrandLockup,
    DisplayTitle,
    PublicKicker,
    PublicNav,
    PublicPanel,
    PublicStage,
  } from "$lib/components/layout";
  import { Button } from "$lib/ui/components/button";
  import * as m from "$lib/paraglide/messages";

  const isNotFound = $derived(page.status === 404);
  const headTitle = $derived(
    isNotFound ? m.error_page_head_title_404() : m.error_page_head_title_default(),
  );
  const kicker = $derived(
    isNotFound ? m.error_page_kicker_404() : m.error_page_kicker_default(),
  );
  const title = $derived(
    isNotFound ? m.error_page_title_404() : m.error_page_title_default(),
  );
  const copy = $derived(isNotFound ? m.error_page_copy_404() : m.error_page_copy_default());
</script>

<svelte:head>
  <title>{headTitle}</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<PublicStage variant="default" class="error-stage">
  <PublicNav>
    <BrandLockup />
  </PublicNav>

  <section class="error-page">
    <PublicPanel class="error-card">
      <div class="error-card__status" aria-hidden="true">{page.status || 500}</div>
      <div class="error-card__content">
        <PublicKicker variant={isNotFound ? "yellow" : "cyan"}>{kicker}</PublicKicker>
        <DisplayTitle class="error-card__title">{title}</DisplayTitle>
        <p class="error-card__copy">{copy}</p>
        <Button href="/" size="lg" class="error-card__action">
          {m.error_page_home_action()}
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </PublicPanel>
  </section>
</PublicStage>

<style>
  :global(.error-stage) {
    min-height: 100dvh;
  }

  .error-page {
    display: grid;
    place-items: center;
    flex: 1;
    width: min(100%, 78rem);
    margin-inline: auto;
    padding: clamp(2rem, 8vw, 6rem) clamp(1rem, 5vw, 3rem) clamp(4rem, 10vw, 8rem);
  }

  :global(.error-card) {
    position: relative;
    display: grid;
    width: min(100%, 52rem);
    min-height: 28rem;
    align-items: end;
    overflow: hidden;
    padding: clamp(1.5rem, 5vw, 3rem);
  }

  .error-card__status {
    position: absolute;
    top: -0.12em;
    right: -0.04em;
    color: rgba(16, 16, 20, 0.045);
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(9rem, 28vw, 18rem);
    font-weight: 700;
    line-height: 0.8;
    letter-spacing: -0.08em;
    pointer-events: none;
  }

  .error-card__content {
    position: relative;
    z-index: 1;
    display: flex;
    max-width: 36rem;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-5);
  }

  :global(.error-card__title) {
    max-width: 12ch;
    font-size: clamp(2.75rem, 7vw, 5.5rem);
  }

  .error-card__copy {
    max-width: 46ch;
    margin: 0;
    color: #525258;
    font-size: clamp(1rem, 2vw, 1.125rem);
    line-height: 1.6;
  }

  :global(.error-card__action) {
    margin-top: var(--space-2);
  }

  @media (max-width: 640px) {
    :global(.error-card) {
      min-height: 30rem;
    }

    .error-card__status {
      top: 0;
    }
  }
</style>
