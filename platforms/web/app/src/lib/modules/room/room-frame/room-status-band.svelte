<script lang="ts">
  import type { Snippet } from "svelte";
  import { ArrowLeft } from "@lucide/svelte";
  import { Badge, type BadgeVariant } from "@partyround/ui/badge";
  import type { MarkName } from "@partyround/display-model";
  import { Mark } from "$lib/components/mark";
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
  }: Props = $props();

  const SIGNAL_BADGE = {
    live: "success",
    syncing: "neutral",
    reconnecting: "warning",
    offline: "danger",
  } as const satisfies Record<RoomSignal, BadgeVariant>;
</script>

<div class="room-band" aria-label={statusLabel}>
  <a class="room-band__back" href={backHref} aria-label={backLabel}>
    <ArrowLeft strokeWidth={1.75} />
  </a>
  {#if mark}
    <Mark name={mark} size="var(--space-8)" />
  {/if}
  <div class="room-band__text">
    <h1 class="room-band__name" title={name}>{name}</h1>
    <p class="room-band__meta">
      {#each meta as item, index (index)}
        {#if index > 0}<span class="room-band__sep" aria-hidden="true">·</span>{/if}
        <span>{item}</span>
      {/each}
    </p>
  </div>
  {#if actions}
    <div class="room-band__actions">{@render actions()}</div>
  {/if}
  <Badge variant={SIGNAL_BADGE[signal]} class="room-band__signal" aria-live="polite">
    <i class={["room-band__dot", signal === "live" && "is-live"]} aria-hidden="true"></i>
    {signalLabel}
  </Badge>
</div>

<style>
  .room-band {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--space-14);
    padding-block: var(--space-2);
    border-bottom: 1px solid var(--color-border);
  }

  .room-band__back {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: var(--space-8);
    height: var(--space-8);
    color: var(--color-foreground-muted);
    border-radius: var(--control-radius);
    transition:
      background-color var(--duration-fast) ease,
      color var(--duration-fast) ease,
      transform var(--duration-fast) var(--ease-out);
  }

  .room-band__back:active {
    transform: scale(0.97);
  }

  .room-band__back :global(svg) {
    width: var(--space-4);
    height: var(--space-4);
  }

  @media (hover: hover) and (pointer: fine) {
    .room-band__back:hover {
      color: var(--color-foreground);
      background: var(--color-fill);
    }
  }

  @media (pointer: coarse) {
    .room-band__back {
      width: var(--space-11);
      height: var(--space-11);
      margin-left: calc(-1 * var(--space-2_5));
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

  .room-band__meta {
    display: inline-flex;
    gap: var(--space-1_5);
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .room-band__sep {
    color: var(--color-foreground-subtle);
  }

  .room-band__actions {
    display: flex;
    flex-shrink: 0;
    gap: var(--space-2);
  }

  .room-band__dot {
    width: var(--space-1_5);
    height: var(--space-1_5);
    background: currentColor;
    border-radius: var(--pill-radius);
  }

  /* A slow breath says the socket is alive without drawing the eye. */
  .room-band__dot.is-live {
    animation: room-band-breathe 2.4s var(--ease-in-out) infinite;
  }

  @keyframes room-band-breathe {
    50% {
      opacity: 0.35;
    }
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
