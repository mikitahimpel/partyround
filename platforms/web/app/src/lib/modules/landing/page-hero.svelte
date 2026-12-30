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
    /** A scene with a height of its own (a chat), laid out at that height instead of being
        fitted into the space the copy leaves. */
    sceneHeight?: "fit" | "content";
  };

  let { kicker, title, copy, actions, scene, footnote, mark, sceneHeight = "fit" }: Props =
    $props();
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
  <div class={["page-hero__scene", sceneHeight === "content" && "page-hero__scene--content"]}>
    {@render scene()}
  </div>
</section>

<style>
  /* The hero is the first screen: it fills the viewport under the sticky header (3.5rem and a
     1px border) and the scene shrinks to the space the copy leaves. On a screen too short for
     the copy alone, the hero grows with it instead of clipping. */
  .page-hero {
    --page-hero-height: calc(100svh - var(--public-header-height) - 1px);
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: var(--space-8);
    box-sizing: border-box;
    width: min(100%, var(--public-content-width));
    min-height: var(--page-hero-height);
    margin-inline: auto;
    padding: var(--space-8) var(--public-gutter);
  }

  @media (min-width: 1024px) {
    .page-hero {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr);
      align-items: center;
      gap: var(--space-16);
      padding-block: var(--space-12);
    }
  }

  /* A size container, so the card can take the largest box of its own proportions that fits. */
  .page-hero__scene {
    display: grid;
    place-items: center;
    align-self: stretch;
    min-height: 0;
    container-type: size;
  }

  /* A size container takes no height from its content, so a scene that is laid out by its own
     text (the chat) only measures its width. */
  .page-hero__scene--content {
    align-self: center;
    container-type: inline-size;
  }

  /* Smaller than this the picture stops reading as a room; a short phone shows the copy alone. */
  @container (max-height: 10rem) {
    .page-hero__scene :global(.scene-card) {
      display: none;
    }
  }

  .page-hero__scene :global(.scene-card) {
    width: min(100cqw, 100cqh * var(--scene-card-ratio));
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
      gap: var(--space-6);
      padding-block: var(--space-6);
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
