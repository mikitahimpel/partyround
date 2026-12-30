<script lang="ts">
  import type { Snippet } from "svelte";
  import { BackButton } from "$lib/components/layout";
  import { LiveBadge, StatusBadge, type BadgeVariant } from "@partyround/ui/badge";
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
  <BackButton href={backHref} label={backLabel} />
  {#if mark}
    <Mark name={mark} size="var(--space-8)" />
  {/if}
  <div class="room-band__text">
    <h1 class="room-band__name" title={name}>{name}</h1>
    <p class="room-band__meta">
      {#each meta as item, index (index)}
        {#if index > 0}<span class="room-band__sep" aria-hidden="true">·</span
          ><span class="room-band__spoken-sep">, </span>{/if}
        <span>{item}</span>
      {/each}
    </p>
  </div>
  {#if actions}
    <div class="room-band__actions">{@render actions()}</div>
  {/if}
  {#if signal === "live"}
    <LiveBadge class="room-band__signal" aria-live="polite">{signalLabel}</LiveBadge>
  {:else}
    <StatusBadge variant={SIGNAL_BADGE[signal]} class="room-band__signal" aria-live="polite">
      {signalLabel}
    </StatusBadge>
  {/if}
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

  .room-band__sep {
    margin-inline: var(--space-1_5);
    color: var(--color-foreground-subtle);
  }

  /* Read aloud in place of the dot, so the items do not run together. */
  .room-band__spoken-sep {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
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
