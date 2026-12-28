<script lang="ts" module>
  import type { BadgeVariant } from "@partyround/ui/badge";
  import type { Room } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  // An enterable lobby is the default; its action says so, so only notable states get a badge.
  const STATUS_BADGE = {
    created: null,
    open: null,
    active: "accent",
    completed: "neutral",
    archived: "outline",
  } as const satisfies Record<Room["status"], BadgeVariant | null>;

  const STATUS_LABEL = {
    created: m.room_card_status_ready,
    open: m.room_card_status_open,
    active: m.room_card_status_live,
    completed: m.room_card_status_completed,
    archived: m.room_card_status_archived,
  } as const satisfies Record<Room["status"], () => string>;

  const MODE_LABEL = {
    "who-am-i": m.room_layout_mode_whoami,
    quiz: m.room_layout_mode_quiz,
    signal: m.room_layout_mode_signal,
  } as const satisfies Record<Room["mode"], () => string>;

  function isClosed(status: Room["status"]) {
    return status === "completed" || status === "archived";
  }
</script>

<script lang="ts">
  import { ChevronRight } from "@lucide/svelte";
  import { Badge } from "@partyround/ui/badge";
  import RoomThumb from "../room-thumb/room-thumb.svelte";

  type Props = {
    room: Room;
  };
  let { room }: Props = $props();

  const closed = $derived(isClosed(room.status));
  const badge = $derived(STATUS_BADGE[room.status]);
  const actionLabel = $derived(room.status === "active" ? m.room_row_rejoin() : m.room_row_open());
</script>

<svelte:element
  this={closed ? "div" : "a"}
  class={["room-row", closed && "is-closed"]}
  href={closed ? undefined : `/app/room/${room.code}`}
>
  <RoomThumb code={room.code} mode={room.mode} muted={closed} />
  <span class="room-row__text">
    <span class="room-row__name">{room.name}</span>
    <span class="room-row__meta">
      <span class="room-row__code">{room.code}</span>
      <span class="room-row__sep" aria-hidden="true">·</span>
      <span>{MODE_LABEL[room.mode]()}</span>
      <span class="room-row__sep" aria-hidden="true">·</span>
      <span>{m.room_row_seats({ count: room.maxPlayers })}</span>
    </span>
  </span>
  {#if badge}
    <Badge variant={badge}>
      {#if room.status === "active"}<i class="room-row__dot" aria-hidden="true"></i>{/if}
      {STATUS_LABEL[room.status]()}
    </Badge>
  {:else}
    <span aria-hidden="true"></span>
  {/if}
  {#if !closed}
    <span class="room-row__action">
      <span class="room-row__action-label">{actionLabel}</span>
      <ChevronRight aria-hidden="true" />
    </span>
  {/if}
</svelte:element>

<style>
  .room-row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    gap: var(--space-3);
    align-items: center;
    min-height: var(--space-16);
    padding: var(--space-3) var(--space-4);
    color: var(--color-foreground);
    text-decoration: none;
    transition: background-color var(--duration-fast) ease;
  }

  a.room-row:active {
    background: var(--color-fill);
  }

  a.room-row:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: -2px;
  }

  @media (hover: hover) and (pointer: fine) {
    a.room-row:hover {
      background: var(--color-fill);
    }

    a.room-row:hover .room-row__action {
      color: var(--color-foreground);
      background: var(--color-surface);
      border-color: var(--color-border-strong);
    }
  }

  .room-row__text {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .room-row__name {
    overflow: hidden;
    font-size: var(--text-body-lg);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body-lg--line-height);
    letter-spacing: var(--text-body-lg--letter-spacing);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .room-row__meta {
    display: flex;
    gap: var(--space-1_5);
    overflow: hidden;
    white-space: nowrap;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
    font-variant-numeric: tabular-nums;
  }

  .room-row__meta > :last-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .room-row__code {
    font-family: var(--font-mono);
    letter-spacing: 0.02em;
  }

  .room-row__sep {
    color: var(--color-foreground-subtle);
  }

  .room-row__dot {
    width: var(--space-1_5);
    height: var(--space-1_5);
    background: currentColor;
    border-radius: var(--radius-full);
  }

  .room-row__action {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    height: var(--space-8);
    padding: 0 var(--space-2) 0 var(--space-3);
    color: var(--color-foreground-muted);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    transition:
      background-color var(--duration-fast) ease,
      border-color var(--duration-fast) ease,
      color var(--duration-fast) ease;
  }

  .room-row__action :global(svg) {
    width: var(--space-4);
    height: var(--space-4);
  }

  .room-row.is-closed {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }

  .room-row.is-closed .room-row__name {
    color: var(--color-foreground-muted);
    font-weight: var(--font-weight-medium);
  }

  @media (max-width: 639px) {
    .room-row {
      gap: var(--space-3);
      padding: var(--space-3);
    }

    .room-row__action {
      width: var(--space-6);
      height: auto;
      padding: 0;
      border: 0;
      justify-content: flex-end;
    }

    .room-row__action-label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
</style>
