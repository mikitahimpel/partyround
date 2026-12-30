<script lang="ts">
  import type { Snippet } from "svelte";
  import { Effect, Fiber } from "effect";
  import { stageColors } from "@partyround/display-model";
  import type { UiLocale } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import {
    ChromeEvent,
    initialChrome,
    transitionChrome,
    type ChromeState,
  } from "./chrome-machine";
  import { keepScreenAwake, toggleFullscreen } from "./screen-services";
  import { materialCss } from "../kit/material";

  // How often a still pointer is checked; well under the idle time, so the cursor leaves on cue.
  const IDLE_CHECK_MS = 500;
  const FULLSCREEN_KEY = "f";

  type Props = {
    /** A link shown beside Fullscreen, such as the way out of the demo. */
    exit?: { href: string; label: string };
    /** The language on the screen, which follows the room rather than the page. */
    locale: UiLocale;
    children: Snippet;
  };
  let { exit, locale, children }: Props = $props();

  let root: HTMLDivElement | undefined = $state();
  let chrome: ChromeState = $state(initialChrome(Date.now()));
  let fullscreen = $state(false);

  const send = (event: ChromeEvent) => {
    chrome = transitionChrome(chrome, event);
  };

  const onPointerMove = () => send(ChromeEvent.PointerMoved({ at: Date.now() }));

  const toggle = () => {
    if (root !== undefined) {
      Effect.runFork(Effect.ignore(toggleFullscreen(root)));
    }
  };

  // Typing in a field elsewhere on the page never reaches here: the display has no fields.
  const onKeyDown = (event: KeyboardEvent) => {
    const plainKey = !event.metaKey && !event.ctrlKey && !event.altKey;
    if (plainKey && event.key.toLowerCase() === FULLSCREEN_KEY) {
      toggle();
    }
  };

  const onFullscreenChange = () => {
    fullscreen = document.fullscreenElement !== null;
  };

  $effect(() => {
    const timer = setInterval(() => send(ChromeEvent.Tick({ at: Date.now() })), IDLE_CHECK_MS);
    return () => clearInterval(timer);
  });

  $effect(() => {
    const awake = Effect.runFork(keepScreenAwake);
    return () => {
      Effect.runFork(Fiber.interrupt(awake));
    };
  });
</script>

<svelte:window onkeydown={onKeyDown} />
<svelte:document onfullscreenchange={onFullscreenChange} />

<!-- The controls keep a band of their own under the stage, so they never cover what it shows. -->
<div
  bind:this={root}
  class={["chrome", { idle: chrome._tag === "Hidden" }]}
  style="background: {stageColors.ground}"
  onpointermove={onPointerMove}
  role="presentation"
>
  <div class="stage">{@render children()}</div>
  <div class="controls" style="--control-bg: {stageColors.card}; --control-ink: {stageColors.text};
    --control-surface: {materialCss('surface')}; --control-kbd: {stageColors.cardRaised}">
    {#if exit !== undefined}
      <a class="control" href={exit.href}>{exit.label}</a>
    {/if}
    <button class="control" type="button" onclick={toggle}>
      {fullscreen ? m.display_fullscreen_exit({}, { locale }) : m.display_fullscreen_enter({}, { locale })}
      <kbd>F</kbd>
    </button>
  </div>
</div>

<style>
  .chrome {
    position: fixed;
    inset: 0;
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
  }

  .stage {
    position: relative;
    min-height: 0;
  }

  .idle {
    cursor: none;
  }

  .controls {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 0 24px 16px;
    transition: opacity 200ms ease;
  }

  .idle .controls {
    opacity: 0;
    pointer-events: none;
  }

  .control {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 16px;
    color: var(--control-ink);
    font: 600 15px/1.2 -apple-system, BlinkMacSystemFont, "Inter Variable", system-ui,
      sans-serif;
    text-decoration: none;
    background: var(--control-bg);
    border: 0;
    border-radius: 999px;
    box-shadow: var(--control-surface);
    cursor: pointer;
  }

  .control:focus-visible {
    outline-color: var(--control-ink);
  }

  kbd {
    padding: 1px 7px;
    font: inherit;
    font-size: 13px;
    border: 0;
    border-radius: 6px;
    background: var(--control-kbd);
  }
</style>
