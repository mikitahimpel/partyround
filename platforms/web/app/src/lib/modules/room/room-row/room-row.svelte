<script lang="ts" module>
  import type { BadgeVariant } from "@partyround/ui/badge";
  import type { Room } from "@partyround/schema";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";

  // An enterable lobby is the default; its action says so, so only notable states get a badge.
  const STATUS_BADGE = {
    created: null,
    open: null,
    active: "success",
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
    board: boardName,
  } as const satisfies Record<Room["mode"], () => string>;

  function isClosed(status: Room["status"]) {
    return status === "completed" || status === "archived";
  }
</script>

<script lang="ts">
  import { ChevronRight } from "@lucide/svelte";
  import { Badge, LiveBadge } from "@partyround/ui/badge";
  import { Row } from "@partyround/ui/row";
  import { Mark } from "$lib/components/mark";

  type Props = {
    room: Room;
  };
  let { room }: Props = $props();

  const closed = $derived(isClosed(room.status));
  const badge = $derived(STATUS_BADGE[room.status]);
  const actionLabel = $derived(room.status === "active" ? m.room_row_rejoin() : m.room_row_open());
</script>

<!-- A saved room: a link while it can be entered, a dimmed line once it has ended. -->
<Row
  title={room.name}
  href={closed ? undefined : `/app/room/${room.code}`}
  muted={closed}
>
  {#snippet leading()}<Mark name={room.mode} size="var(--space-10)" muted={closed} />{/snippet}
  {#snippet detail()}
    <span class="room-row__code">{room.code}</span>
    <span class="room-row__sep" aria-hidden="true">·</span>
    <span>{MODE_LABEL[room.mode]()}</span>
    <span class="room-row__sep" aria-hidden="true">·</span>
    <span>{m.room_row_seats({ count: room.maxPlayers })}</span>
  {/snippet}
  {#snippet trailing()}
    {#if badge}
      {#if room.status === "active"}
        <LiveBadge>{STATUS_LABEL[room.status]()}</LiveBadge>
      {:else}
        <Badge variant={badge}>{STATUS_LABEL[room.status]()}</Badge>
      {/if}
    {/if}
    {#if !closed}
      <span class="room-row__action">
        <span class="room-row__action-label">{actionLabel}</span>
        <ChevronRight aria-hidden="true" />
      </span>
    {/if}
  {/snippet}
</Row>

<style>
  .room-row__code {
    font-family: var(--font-mono);
    letter-spacing: 0.02em;
  }

  .room-row__sep {
    margin-inline: var(--space-1);
    color: var(--color-foreground-subtle);
  }

  /* Says what the row does; the whole row is the link. */
  .room-row__action {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
  }

  .room-row__action :global(svg) {
    width: var(--space-4);
    height: var(--space-4);
  }

  @media (max-width: 639px) {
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
