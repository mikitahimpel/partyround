<script lang="ts">
  import type { Heading, PropSize } from "@partyround/game-sdk/screen";
  import { fitTitle, stageColors, stageType } from "@partyround/display-model";
  import Prop from "../kit/prop.svelte";
  import StagePicture from "../kit/stage-picture.svelte";
  import StageText from "../kit/stage-text.svelte";
  import TimerPuck from "../kit/timer-puck.svelte";

  const PROP_BOXES: Readonly<Record<PropSize, { width: number; height: number }>> = {
    hero: { width: 400, height: 380 },
    large: { width: 380, height: 380 },
    // Picture answers need the height: the heading gives up a third of its own.
    compact: { width: 260, height: 260 },
    small: { width: 240, height: 240 },
  };
  const PICTURES = { large: { width: 400, height: 300 }, medium: { width: 320, height: 240 } };
  const PUCKS = { large: 260, medium: 200 };
  // A picture beside a prop shares its rounder corner; beside plain copy it is a touch tighter.
  const PROP_PICTURE_RADIUS = 32;
  const PLAIN_PICTURE_RADIUS = 28;
  const COUNTER_SIZE = 96;
  const COUNTER_TOTAL_SIZE = 36;
  const COUNTER_INK = "#1d3a3c";
  // The card stack's own drawn edge leaves a gutter; pulling it left lines its face up.
  const COUNTER_PROP_STYLE = "margin-left: -30px";

  let { heading, now }: { heading: Heading; now: number } = $props();

  const prop = $derived(heading.prop);
  const kind = $derived(prop === undefined ? "plain" : prop.size === "hero" ? "hero" : "prop");
  const pictureRadius = $derived(prop === undefined ? PLAIN_PICTURE_RADIUS : PROP_PICTURE_RADIUS);
  const shown = $derived(prop?.counter);

  // A title given lines fits them by shrinking, as the TV's does natively: measured here, it
  // takes the largest size whose lines hold it and whose longest word fits whole, down to 48.
  let titleWidth = $state(0);
  // The title box's width, kept current as the stage resizes. Where there is no ResizeObserver
  // (a test's DOM) it is read once, which is all a still screen needs.
  const measureTitle = (node: HTMLElement) => {
    titleWidth = node.clientWidth;
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      titleWidth = node.clientWidth;
    });
    observer.observe(node);
    return () => observer.disconnect();
  };
  const titleFit = $derived(
    heading.lines === undefined
      ? { fontSize: stageType[heading.scale].fontSize, lines: undefined }
      : fitTitle({
          text: heading.title,
          width: titleWidth,
          lines: heading.lines,
          size: stageType[heading.scale].fontSize,
        }),
  );
  const titleStyle = $derived(
    `font-size: ${titleFit.fontSize}px; line-height: ${Math.round(titleFit.fontSize * 1.06)}px`,
  );
</script>

{#snippet counter(current: number, total: number)}
  <div class="counter">
    <StageText
      role="hero"
      color={COUNTER_INK}
      style="font-size: {COUNTER_SIZE}px; line-height: {COUNTER_SIZE}px; font-weight: 900"
    >
      {current}
    </StageText>
    <StageText
      role="label"
      color={COUNTER_INK}
      style="font-size: {COUNTER_TOTAL_SIZE}px; line-height: {COUNTER_TOTAL_SIZE}px"
    >
      /{total}
    </StageText>
  </div>
{/snippet}

<!-- The top of a play screen. Its spacing follows what it holds: a hero prop gets the most
  air, a card with a counter sits close to its question, plain copy sits between them. -->
<div class={["row", kind]}>
  {#if prop !== undefined}
    {#if shown !== undefined}
      <Prop name={prop.name} box={PROP_BOXES[prop.size]} style={COUNTER_PROP_STYLE}>
        {#snippet face()}
          {@render counter(shown.current, shown.total)}
        {/snippet}
      </Prop>
    {:else}
      <Prop name={prop.name} box={PROP_BOXES[prop.size]} />
    {/if}
  {/if}
  {#if heading.detail === undefined}
    <div class="title" {@attach measureTitle}>
      <StageText role={heading.scale} lines={titleFit.lines} style={titleStyle}>
        {heading.title}
      </StageText>
    </div>
  {:else}
    <div class="copy" {@attach measureTitle}>
      <StageText role={heading.scale} lines={titleFit.lines} style={titleStyle}>
        {heading.title}
      </StageText>
      <StageText role="lead" color={stageColors.textMuted}>{heading.detail}</StageText>
    </div>
  {/if}
  {#each heading.aside as aside (aside._tag)}
    {#if aside._tag === "Timer"}
      <TimerPuck endsAt={aside.endsAt} {now} size={PUCKS[aside.size]} />
    {:else}
      <StagePicture image={aside.image} size={PICTURES[aside.size]} radius={pictureRadius} />
    {/if}
  {/each}
</div>

<style>
  .title {
    flex: 1;
    min-width: 0;
  }

  .row {
    display: flex;
    flex: none;
    align-items: center;
  }

  .hero {
    gap: 48px;
  }

  .prop {
    gap: 24px;
  }

  .plain {
    gap: 40px;
  }

  .copy {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .hero .copy {
    justify-content: center;
    gap: 24px;
  }

  .counter {
    display: flex;
    align-items: baseline;
    gap: 4px;
  }
</style>
