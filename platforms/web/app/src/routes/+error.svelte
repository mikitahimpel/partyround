<script lang="ts">
  import { localeHref } from "$lib/core";
  import ArrowRight from "@lucide/svelte/icons/arrow-right";
  import { page } from "$app/state";
  import { DisplayTitle, PublicKicker, PublicStage } from "$lib/components/layout";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  const isNotFound = $derived(page.status === 404);
  const headTitle = $derived(
    isNotFound ? m.error_page_head_title_404() : m.error_page_head_title_default(),
  );
  const kicker = $derived(isNotFound ? m.error_page_kicker_404() : m.error_page_kicker_default());
  const title = $derived(isNotFound ? m.error_page_title_404() : m.error_page_title_default());
  const copy = $derived(isNotFound ? m.error_page_copy_404() : m.error_page_copy_default());
</script>

<svelte:head>
  <title>{headTitle}</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<PublicStage variant="auth">
  <section class="error-page">
    <PublicKicker>{kicker}</PublicKicker>
    <DisplayTitle>{title}</DisplayTitle>
    <p class="error-page__copy">{copy}</p>
    <div class="error-page__actions">
      <Button href={localeHref("/")} size="lg">
        {m.error_page_home_action()}
        <ArrowRight aria-hidden="true" />
      </Button>
    </div>
  </section>
</PublicStage>

<style>
  .error-page {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    width: min(100%, 40rem);
    margin-inline: auto;
    padding: var(--space-16) var(--public-gutter);
    text-align: center;
  }

  .error-page :global(.display-title) {
    max-width: 18ch;
  }

  .error-page__copy {
    max-width: 44ch;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body-lg);
    line-height: var(--leading-relaxed);
  }

  .error-page__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    margin-top: var(--space-4);
  }
</style>
