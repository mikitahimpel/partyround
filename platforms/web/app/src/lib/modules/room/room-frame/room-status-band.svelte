<script lang="ts">
  import type { Snippet } from "svelte";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import { BackButton } from "$lib/components/layout";
  import { LiveBadge, StatusBadge, type BadgeVariant } from "@partyround/ui/badge";
  import type { MarkName } from "@partyround/display-model";
  import { Mark } from "$lib/components/mark";
  import { Skeleton } from "@partyround/ui/skeleton";
  import type { RoomSignal } from "../room-session";

  type Props = {
    name: string;
    meta: ReadonlyArray<string>;
    signal: RoomSignal;
    signalLabel: string;
    backHref: string;
    backLabel: string;
    statusLabel: string;
    actions?: Snippet;
    /** The room's game, once the room has loaded. */
    mark?: MarkName;
    /** The room has not arrived yet: the mark's place is held by a placeholder. */
    markPending?: boolean;
    /** A tap on the name opens the room's sheet, where the whole name stands. */
    onNameTap?: () => void;
  };

  let {
    name,
    meta,
    signal,
    signalLabel,
    backHref,
    backLabel,
    statusLabel,
    actions,
    mark,
    markPending = false,
    onNameTap,
  }: Props = $props();

  const SIGNAL_BADGE = {
    live: "success",
    syncing: "neutral",
    reconnecting: "warning",
    offline: "danger",
  } as const satisfies Record<RoomSignal, BadgeVariant>;
</script>

<div class="room-band" aria-label={statusLabel}>
  <BackButton href={backHref} label={backLabel} />
  <!-- On a phone the room's signal is a dot on its game's mark; the badge's word stays for
       screen readers. -->
  <span class="room-band__mark">
    {#if mark}
      <Mark name={mark} size="var(--room-band-mark)" />
    {:else if markPending}
      <Skeleton
        width="var(--room-band-mark)"
        height="var(--room-band-mark)"
        radius="var(--control-radius)"
      />
    {/if}
    <span class="room-band__dot" data-signal={signal} aria-hidden="true"></span>
  </span>
  <div class="room-band__text">
    <h1 class="room-band__name" title={name}>
      {#if onNameTap}
        <!-- Pressable at a glance: a chevron beside the name and a plate under the pointer. -->
        <button type="button" class="room-band__name-button" onclick={onNameTap}>
          <span class="room-band__name-text">{name}</span>
          <ChevronDown class="room-band__name-chevron" aria-hidden="true" />
        </button>
      {:else}
        {name}
      {/if}
    </h1>
    <p class="room-band__meta">
      {#each meta as item, index (index)}
        <span class="room-band__item"
          >{#if index > 0}<span class="room-band__sep">, </span>{/if}<span
            class="room-band__item-text">{item}</span
          ></span
        >
      {/each}
    </p>
  </div>
  <!-- The room's controls and its signal as one group on the trailing edge, one height. -->
  <div class="room-band__controls">
    {#if actions}{@render actions()}{/if}
    {#if signal === "live"}
      <LiveBadge class="room-band__signal is-live" aria-live="polite">
        <span class="room-band__signal-text">{signalLabel}</span>
      </LiveBadge>
    {:else}
      <StatusBadge variant={SIGNAL_BADGE[signal]} class="room-band__signal" aria-live="polite">
        <span class="room-band__signal-text">{signalLabel}</span>
      </StatusBadge>
    {/if}
  </div>
</div>

<style>
  .room-band__controls {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: var(--space-2);
  }

  /* The signal stands as tall as TV beside it: one height for a header bar's controls and
     badges. */
  .room-band__controls > :global(.room-band__signal) {
    height: var(--chrome-control-height);
    padding-inline: var(--space-3);
  }

  /* A phone needs the room's name more than the signal's word: the coloured dot alone says
     it (live, syncing, reconnecting, offline), and the word stays for screen readers. */
  @media (max-width: 479px) {
    /* The dot alone sits in a circle as big as the header's icon buttons beside it. */
    .room-band__controls > :global(.room-band__signal) {
      justify-content: center;
      gap: 0;
      width: var(--chrome-control-height);
      padding-inline: 0;
    }

    /* Zero-size text takes no room but is still read out. */
    .room-band__signal-text {
      font-size: 0;
    }
  }

  .room-band {
    --room-band-mark: var(--space-8);
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--space-14);
    /* The controls sit on the column's edges, like the cards below; the material reaches
       past them by its padding. 12px all round keeps the 32px capsules concentric with the
       56px band. */
    margin-inline: calc(-1 * var(--space-3));
    padding: var(--space-3);
    /* Solid, like the app's bar it docks under: the stage scrolling below never shows through
       its name and buttons, blur or no blur. */
    background: var(--color-background);
  }

  .room-band__text {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: var(--space-3);
    min-width: 0;
  }

  .room-band__name {
    margin: 0;
    overflow: hidden;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* The name and the meta line give way to the actions and the badge: they shrink and end
     in an ellipsis rather than run under them. */
  .room-band__meta {
    max-width: 100%;
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  /* Items too wide for one line move to the next one whole; a single item still too wide ends in
     an ellipsis. Each item after the first draws its dot in the gap before it, so the dot of an
     item that starts a line falls outside the box and is clipped. */
  .room-band__meta {
    display: flex;
    flex-wrap: wrap;
    column-gap: var(--room-band-sep-gap);
    /* rem, not em: the separator that reads it has no font size of its own. */
    --room-band-sep-gap: calc(var(--space-1_5) * 2 + 0.25rem);
  }

  .room-band__item {
    position: relative;
    min-width: 0;
    max-width: 100%;
  }

  .room-band__item-text {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* A comma for screen readers and copied text, drawn as a silent dot that takes no room. */
  .room-band__sep {
    position: absolute;
    top: 0;
    right: 100%;
    width: var(--room-band-sep-gap);
    font-size: 0;
    line-height: 0;
    text-align: center;
  }

  .room-band__sep::before {
    content: "·" / "";
    display: block;
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  /* The name as a button keeps the heading's look; the text, not the button, takes the
     ellipsis, so the focus ring (drawn inside) is never cut. It opens the room's sheet. */
  /* The heading still clips: anything past its edge (the audit's long words) never widens
     the page. The button sits inside it, its ring drawn inside, so nothing of it is cut. */
  .room-band__name:has(.room-band__name-button) {
    display: flex;
    min-width: 0;
  }

  .room-band__name-button {
    --focus-ring-offset: var(--focus-ring-inset);
    display: inline-flex;
    flex: 0 1 auto;
    align-items: center;
    gap: var(--space-1);
    min-width: 0;
    max-width: 100%;
    padding: 0 var(--space-1_5);
    border: 0;
    border-radius: var(--control-inner-radius);
    color: inherit;
    font: inherit;
    text-align: start;
    background: none;
    cursor: pointer;
    transition: background-color var(--duration-fast) ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .room-band__name-button:hover {
      background: var(--color-fill-hover);
    }
  }

  .room-band__name-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .room-band__name-button :global(.room-band__name-chevron) {
    flex-shrink: 0;
    width: var(--space-4);
    height: var(--space-4);
    color: var(--color-foreground-muted);
  }

  .room-band__mark {
    position: relative;
    display: grid;
    flex-shrink: 0;
  }

  .room-band__dot {
    display: none;
  }

  /* A phone's room bar: one 52px line under the status bar, the app's own bar hidden. The name
     takes up to two lines beside the mark; the signal is a dot on the mark, not a control. */
  @media (max-width: 639px) {
    .room-band {
      --room-band-mark: var(--space-7);
      min-height: var(--room-bar-height);
      padding-block: var(--space-1);
    }

    .room-band__dot {
      position: absolute;
      right: calc(-1 * var(--space-0_5));
      bottom: calc(-1 * var(--space-0_5));
      display: block;
      width: var(--space-2_5);
      height: var(--space-2_5);
      border-radius: var(--pill-radius);
      background: var(--color-foreground-subtle);
      box-shadow: 0 0 0 var(--space-0_5) var(--color-background);
    }

    /* Every control in the bar is one round 44px target, centred in its 52px: back, TV, ⋯. */
    .room-band :global(.btn) {
      --btn-height: var(--control-height-lg);
      width: var(--btn-height);
      padding: 0;
      border-radius: var(--pill-radius);
    }

    .room-band__dot[data-signal="live"] {
      background: var(--color-success);
    }

    .room-band__dot[data-signal="reconnecting"] {
      background: var(--color-warning);
    }

    .room-band__dot[data-signal="offline"] {
      background: var(--color-danger);
    }

    /* The badge keeps its word for screen readers and takes no room. */
    .room-band__controls > :global(.room-band__signal) {
      position: absolute;
      clip-path: inset(50%);
      pointer-events: none;
    }

    /* The bar's one exception to two-line titles: the name on one line with an ellipsis and
       the game under it, which is what fits 52px; a tap on the name shows it whole. */
    .room-band__name {
      font-size: var(--text-base);
      line-height: var(--space-5);
    }

    .room-band__meta {
      font-size: var(--text-xs);
      line-height: var(--space-4);
    }

    /* Under a name that is a button, the game's line starts where the name's text does. */
    .room-band__text:has(.room-band__name-button) .room-band__meta {
      padding-inline-start: var(--space-1_5);
    }

    /* The name and the game take the text column's whole width: the name shortens only when
       it doesn't fit beside the controls. */
    .room-band__text {
      flex-direction: column;
      align-items: stretch;
      row-gap: 0;
    }

    .room-band__name {
      max-width: 100%;
    }


    /* The meta keeps only its first item, the game's name, which always fits; the seats and the
       rest wait for a wider screen instead of ending in an ellipsis. */
    .room-band__item:not(:first-child) {
      display: none;
    }
  }
</style>
