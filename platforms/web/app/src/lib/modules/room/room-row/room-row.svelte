<script lang="ts" module>
  import type { BadgeVariant } from "@partyround/ui/badge";
  import type { Room } from "@partyround/schema";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";

  // Every saved room says where it stands. A running game is the live badge (green dot); the
  // rest are quiet chips. "active" is the game on, "open" the lobby, "created" never started.
  const STATUS_BADGE = {
    created: "outline",
    open: "neutral",
    active: "success",
    completed: "neutral",
    archived: "neutral",
  } as const satisfies Record<Room["status"], BadgeVariant>;

  const STATUS_LABEL = {
    created: m.room_row_status_not_started,
    open: m.room_row_status_lobby,
    active: m.room_row_status_playing,
    completed: m.room_row_status_ended,
    archived: m.room_row_status_ended,
  } as const satisfies Record<Room["status"], () => string>;

  // A finished room names the day it ended, from when it last changed.
  function endedLabel(updatedAt: string | undefined): string {
    if (updatedAt === undefined) return m.room_row_status_ended();
    const date = new Date(updatedAt);
    if (Number.isNaN(date.getTime())) return m.room_row_status_ended();
    const formatted = date.toLocaleDateString(getLocale(), { day: "numeric", month: "short" });
    return m.room_row_status_ended_on({ date: formatted });
  }

  const MODE_LABEL = {
    "who-am-i": m.room_layout_mode_whoami,
    quiz: m.room_layout_mode_quiz,
    board: boardName,
  } as const satisfies Record<Room["mode"], () => string>;

  function isClosed(status: Room["status"]) {
    return status === "completed" || status === "archived";
  }

  function statusLabel(room: Room): string {
    return isClosed(room.status) ? endedLabel(room.updatedAt) : STATUS_LABEL[room.status]();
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
  // A room whose last game ended is still there: its host can open it and play again. Only a
  // room put away in the archive stops being a link.
  const enterable = $derived(room.status !== "archived");
  const badge = $derived(STATUS_BADGE[room.status]);
  const label = $derived(statusLabel(room));
  const actionLabel = $derived(room.status === "active" ? m.room_row_rejoin() : m.room_row_open());
</script>

<!-- A saved room: a link while it can be entered, a dimmed line once it has ended. -->
<Row
  title={room.name}
  href={enterable ? `/app/room/${room.code}` : undefined}
  muted={closed}
>
  {#snippet leading()}<Mark name={room.mode} size="var(--space-10)" muted={closed} />{/snippet}
  {#snippet detail()}
    <span class="room-row__code">{room.code}</span>
    <span class="room-row__sep" aria-hidden="true">·</span>
    <span>{MODE_LABEL[room.mode]()}</span>
    <span class="room-row__sep" aria-hidden="true">·</span>
    <span>{m.room_row_seats({ count: room.maxPlayers })}</span>
    <span class="room-row__status room-row__status--below">{@render status()}</span>
  {/snippet}
  {#snippet trailing()}
    <span class="room-row__status room-row__status--beside">{@render status()}</span>
    {#if enterable}
      <span class="room-row__action">
        <span class="room-row__action-label">{actionLabel}</span>
        <ChevronRight aria-hidden="true" />
      </span>
    {/if}
  {/snippet}
</Row>

<!-- One chip, drawn beside the row on a wide screen and under its details on a phone; the one
     not shown is display: none, so a screen reader hears it once. -->
{#snippet status()}
  {#if room.status === "active"}
    <LiveBadge>{label}</LiveBadge>
  {:else}
    <Badge variant={badge}>{label}</Badge>
  {/if}
{/snippet}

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

  .room-row__status--below {
    display: none;
  }

  @media (max-width: 639px) {
    .room-row__status--beside {
      display: none;
    }

    .room-row__status--below {
      display: flex;
      flex-basis: 100%;
      margin-top: var(--space-1);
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
