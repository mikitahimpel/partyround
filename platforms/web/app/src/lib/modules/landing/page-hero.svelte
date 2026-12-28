<script lang="ts">
  import type { Snippet } from "svelte";
  import type { MarkName } from "@partyround/display-model";
  import { DisplayCopy, DisplayTitle, PublicKicker } from "$lib/components/layout";
  import { Mark } from "$lib/components/mark";

  type Props = {
    kicker: string;
    title: string;
    copy: string;
    actions: Snippet;
    scene: Snippet;
    footnote?: Snippet;
    /** A game page leads with the game's token. */
    mark?: MarkName;
  };

  let { kicker, title, copy, actions, scene, footnote, mark }: Props = $props();
</script>

<section class="page-hero">
  <div class="page-hero__copy">
    {#if mark}
      <Mark name={mark} size="var(--space-16)" />
    {/if}
    <PublicKicker>{kicker}</PublicKicker>
    <DisplayTitle>{title}</DisplayTitle>
    <DisplayCopy>{copy}</DisplayCopy>
    <div class="page-hero__actions">
      {@render actions()}
    </div>
    {#if footnote}
      <p class="page-hero__footnote">{@render footnote()}</p>
    {/if}
  </div>
  <div class="page-hero__scene">
    {@render scene()}
  </div>
</section>

<style>
  .page-hero {
    display: grid;
    align-items: center;
    gap: var(--space-10);
    width: min(100%, var(--public-content-width));
    margin-inline: auto;
    padding: var(--space-12) var(--public-gutter) var(--space-16);
  }

  @media (min-width: 1024px) {
    .page-hero {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: var(--space-16);
      min-height: min(calc(100dvh - var(--public-header-height) - 6rem), 44rem);
      padding-block: var(--space-12);
    }
  }

  .page-hero__copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-5);
  }

  .page-hero__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-top: var(--space-3);
  }

  .page-hero__footnote {
    margin: 0;
    color: var(--color-foreground-subtle);
    font-size: var(--text-body);
  }

  .page-hero__footnote :global(button) {
    padding: 0;
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
    background: none;
    border: 0;
    cursor: pointer;
    text-decoration: underline;
    text-decoration-color: var(--color-border-strong);
    text-underline-offset: 3px;
  }

  @media (max-width: 479px) {
    .page-hero {
      padding-top: var(--space-8);
    }

    .page-hero__actions {
      display: grid;
      width: 100%;
    }

    .page-hero__actions :global(.btn) {
      width: 100%;
    }
  }
</style>
