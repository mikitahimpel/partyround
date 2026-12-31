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

  // The headline rises a word at a time; the words keep the title's own wrapping.
  const titleWords = $derived(title.split(" "));
</script>

<section class={["page-hero", sceneHeight === "content" && "page-hero--content"]}>
  <div class="page-hero__copy">
    {#if mark}
      <Mark name={mark} size="var(--space-16)" />
    {/if}
    <PublicKicker>{kicker}</PublicKicker>
    <DisplayTitle>
      {#each titleWords as word, index (index)}
        {#if index > 0}{" "}{/if}<span class="page-hero__word" style:--word={index}>{word}</span>
      {/each}
    </DisplayTitle>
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
  /* The hero is the first screen: it fills the viewport under the sticky header and the scene
     shrinks to the space the copy leaves. On a screen too short for the copy alone, the hero
     grows with it instead of clipping. */
  .page-hero {
    --page-hero-height: calc(100svh - var(--public-header-height));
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
    /* A scene that tilts toward the pointer turns in perspective, not flat. */
    perspective: 80rem;
  }

  /* A size container takes no height from its content, so a scene that is laid out by its own
     text (the chat) only measures its width. */
  /* A scene with its own height sets the hero's: filling the screen would only leave a gap
     under it. */
  .page-hero--content {
    min-height: 0;
  }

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

  /* A phone is one column: the scene takes its full width, like the cards under it, and the
     hero grows to hold it instead of shrinking the picture into the space the copy leaves. */
  @media (max-width: 599px) {
    .page-hero__scene {
      container-type: inline-size;
    }

    .page-hero__scene :global(.scene-card) {
      width: 100%;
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

  /* The entrance, as CSS animations, so it needs no script and never holds back the first
     paint: the copy rises in sequence (kicker, the headline word by word, the copy, the actions)
     while the scene settles on a soft spring. The scene keeps its full opacity throughout, so the
     picture paints at once. */
  .page-hero__copy > :global(*),
  .page-hero__word {
    --hero-step-delay: 70ms;
    --hero-word-delay: 28ms;
    --hero-step: 0;
    animation:
      hero-fade var(--duration-spring-default) var(--ease-out) both,
      hero-rise var(--duration-spring-default) var(--ease-spring-default) both;
    animation-delay: calc(var(--hero-step) * var(--hero-step-delay));
  }

  .page-hero__copy > :global(:nth-child(2)) {
    --hero-step: 1;
  }

  .page-hero__copy > :global(:nth-child(3)) {
    --hero-step: 3;
  }

  .page-hero__copy > :global(:nth-child(4)) {
    --hero-step: 4;
  }

  .page-hero__copy > :global(:nth-child(n + 5)) {
    --hero-step: 5;
  }

  /* The title itself stays put; its words move, starting one step after the kicker. */
  .page-hero__copy > :global(h1) {
    animation: none;
  }

  .page-hero__word {
    display: inline-block;
    animation-delay: calc(var(--hero-step-delay) + var(--word) * var(--hero-word-delay));
  }

  .page-hero__scene :global(.scene-card) {
    animation: hero-settle var(--duration-spring-bouncy) var(--ease-spring-bouncy) both;
  }

  @keyframes hero-fade {
    from {
      opacity: 0;
    }
  }

  @keyframes hero-rise {
    from {
      transform: translateY(var(--space-4));
    }
  }

  @keyframes hero-settle {
    from {
      transform: translateY(var(--space-6)) scale(0.96);
    }
  }

  /* Reduce Motion: the copy only fades in, in the same order, and the scene is simply there.
     The global rule cuts every animation short, so this one has to outrank it. */
  @media (prefers-reduced-motion: reduce) {
    .page-hero__copy > :global(*:not(h1)),
    .page-hero__word {
      animation: hero-fade var(--duration-enter) ease both !important;
      animation-delay: calc(var(--hero-step) * var(--hero-step-delay)) !important;
    }

    .page-hero__word {
      animation-delay: calc(
        var(--hero-step-delay) + var(--word) * var(--hero-word-delay)
      ) !important;
    }

    .page-hero__scene :global(.scene-card) {
      animation: none;
    }
  }

  @media (max-width: 479px) {
    .page-hero {
      gap: var(--space-6);
      padding-block: var(--space-6) var(--space-12);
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
