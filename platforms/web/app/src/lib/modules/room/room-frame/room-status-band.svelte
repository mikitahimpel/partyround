<script lang="ts">
  import type { Snippet } from "svelte";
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
  {#if mark}
    <Mark name={mark} size="var(--room-band-mark)" />
  {:else if markPending}
    <Skeleton
      width="var(--room-band-mark)"
      height="var(--room-band-mark)"
      radius="var(--control-radius)"
    />
  {/if}
  <div class="room-band__text">
    <h1 class="room-band__name" title={name}>{name}</h1>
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
    border-radius: var(--card-radius);
    background: var(--material-bar);
    -webkit-backdrop-filter: var(--material-blur);
    backdrop-filter: var(--material-blur);
  }

  @media (prefers-reduced-transparency: reduce) {
    .room-band {
      background: var(--color-background);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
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

  @media (max-width: 639px) {
    .room-band__text {
      flex-direction: column;
      align-items: flex-start;
      row-gap: 0;
    }

    .room-band__name {
      max-width: 100%;
    }

    /* On a phone the name sits beside three round controls: it keeps every word, breaking onto
       a second line between words (never with a hyphen), and the meta stays one line under it,
       its last item ending in an ellipsis. */
    .room-band__name {
      display: -webkit-box;
      white-space: normal;
      overflow-wrap: break-word;
      hyphens: manual;
      text-overflow: clip;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
    }

    .room-band__meta {
      flex-wrap: nowrap;
      hyphens: manual;
    }

    .room-band__item {
      flex-shrink: 0;
    }

    .room-band__item:last-child {
      flex-shrink: 1;
    }
  }
</style>
