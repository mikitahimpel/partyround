<script lang="ts">
  import type { Snippet } from "svelte";
  import { HeaderActions } from "@partyround/ui/action-bar";
  import BackButton from "./back-button.svelte";

  type Props = {
    title: string;
    /** A short sentence-case label above the title (the section of the app). */
    eyebrow?: string;
    subtitle?: string;
    backHref?: string;
    backLabel?: string;
    actions?: Snippet;
    /** One row on every screen: back, the title and the actions, for a page whose content
        fills the window below (a conversation) and cannot spare a row. */
    inline?: boolean;
  };

  let { title, eyebrow, subtitle, backHref, backLabel, actions, inline = false }: Props =
    $props();
</script>

<!-- The head of every /app page: an optional back button, the title block, and actions on the
     trailing edge. The back button is a standard icon button, the same on every page. -->
<header class={["app-page-header", inline && "is-inline"]}>
  {#if backHref}
    <BackButton href={backHref} label={backLabel ?? ""} class="app-page-header__back" />
  {/if}
  <div class="app-page-header__text">
    {#if eyebrow}<span class="app-page-header__eyebrow">{eyebrow}</span>{/if}
    <h1 class="app-page-header__title">{title}</h1>
    {#if subtitle}<p class="app-page-header__subtitle">{subtitle}</p>{/if}
  </div>
  <div class="app-page-header__actions">
    {#if actions}{@render actions()}{/if}
    <HeaderActions />
  </div>
</header>

<style>
  .app-page-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "back back"
      "text actions";
    gap: var(--space-3) var(--space-4);
    align-items: end;
  }

  .app-page-header:not(:has(:global(.app-page-header__back))) {
    grid-template-areas: "text actions";
  }

  .app-page-header :global(.app-page-header__back) {
    grid-area: back;
    justify-self: start;
  }

  .app-page-header__text {
    display: grid;
    grid-area: text;
    gap: var(--space-1);
    min-width: 0;
  }

  .app-page-header__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }

  .app-page-header__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    line-height: var(--text-title-1--line-height);
    letter-spacing: var(--text-title-1--letter-spacing);
  }

  .app-page-header__subtitle {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .app-page-header__actions:not(:has(*)) {
    display: none;
  }

  .app-page-header__actions {
    display: flex;
    grid-area: actions;
    flex-wrap: wrap;
    gap: var(--space-2);
    justify-content: flex-end;
  }

  .app-page-header.is-inline {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: "back text actions";
    align-items: center;
  }

  .is-inline .app-page-header__title {
    overflow: hidden;
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
    letter-spacing: var(--text-title-2--letter-spacing);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* On a phone the actions drop under the title, starting on the page edge. */
  @media (max-width: 639px) {
    .app-page-header:not(.is-inline),
    .app-page-header:not(.is-inline):not(:has(:global(.app-page-header__back))) {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        "back"
        "text"
        "actions";
    }

    .app-page-header:not(.is-inline):not(:has(:global(.app-page-header__back))) {
      grid-template-areas:
        "text"
        "actions";
    }

    .app-page-header:not(.is-inline) .app-page-header__actions {
      justify-content: flex-start;
    }

    .is-inline .app-page-header__title {
      font-size: var(--text-title-3);
      line-height: var(--text-title-3--line-height);
    }
  }
</style>
