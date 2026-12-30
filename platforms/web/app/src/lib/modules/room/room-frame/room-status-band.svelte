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
    /** Every label the signal can show, so its badge keeps the widest one's width and the
        actions beside it never move when the room goes from syncing to live. */
    signalLabels?: ReadonlyArray<string>;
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
    signalLabels = [],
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
  {#if actions}
    <div class="room-band__actions">{@render actions()}</div>
  {/if}
  <span class="room-band__signal-slot">
    {#each signalLabels as label (label)}
      <StatusBadge class="room-band__signal-ghost" aria-hidden="true">{label}</StatusBadge>
    {/each}
    {#if signal === "live"}
      <LiveBadge class="room-band__signal" aria-live="polite">{signalLabel}</LiveBadge>
    {:else}
      <StatusBadge variant={SIGNAL_BADGE[signal]} class="room-band__signal" aria-live="polite">
        {signalLabel}
      </StatusBadge>
    {/if}
  </span>
</div>

<style>
  /* The signal's badges share one cell: the invisible ones hold the widest label's width and
     the shown one sits at the trailing edge of it. */
  .room-band__signal-slot {
    display: grid;
    justify-items: end;
    flex-shrink: 0;
  }

  /* The signal stands as tall as TV beside it: one height for a header bar's controls and
     badges. */
  .room-band__signal-slot > :global(*) {
    grid-area: 1 / 1;
    height: var(--chrome-control-height);
    padding-inline: var(--space-3);
  }

  .room-band__signal-slot > :global(.room-band__signal-ghost) {
    visibility: hidden;
  }

  /* A phone needs the room's name more than a still TV button: the badge takes its own width. */
  @media (max-width: 479px) {
    .room-band__signal-slot > :global(.room-band__signal-ghost) {
      display: none;
    }
  }

  .room-band {
    --room-band-mark: var(--space-8);
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--space-14);
    padding: var(--space-2) var(--space-4) var(--space-2) var(--space-2);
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

  .room-band__actions {
    display: flex;
    flex-shrink: 0;
    gap: var(--space-2);
  }

  .room-band__actions:empty {
    display: none;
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
  }
</style>
