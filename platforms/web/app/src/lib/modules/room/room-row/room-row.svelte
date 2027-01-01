<script lang="ts" module>
  import type { BadgeVariant } from "@partyround/ui/badge";
  import type { Room } from "@partyround/schema";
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

  // A room is a place, not a game: its row says how many games it has played, never which.
  // A game on the table counts once it finishes; until then the first one is "on", not "none".
  function gamesLabel(room: Room): string {
    const played = room.gamesPlayed ?? 0;
    if (played > 0) return m.room_row_games_played({ count: played });
    const gameOn = room.status === "active" || room.currentSession?.endedAt === undefined;
    return gameOn && room.currentSession !== undefined
      ? m.room_row_first_game_on()
      : m.room_row_no_games();
  }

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
  // An ended room opens on its evening's summary; any other on the room itself.
  const href = $derived(closed ? `/app/room/${room.code}/summary` : `/app/room/${room.code}`);
  const badge = $derived(STATUS_BADGE[room.status]);
  const label = $derived(statusLabel(room));
  const actionLabel = $derived(room.status === "active" ? m.room_row_rejoin() : m.room_row_open());
</script>

<!-- A saved room: a link while it can be entered, a dimmed line once it has ended. -->
<Row
  title={room.name}
  {href}
>
  {#snippet leading()}<Mark name="partyround" size="var(--space-10)" muted={closed} />{/snippet}
  {#snippet detail()}
    <span class="room-row__code">{room.code}</span>
    <span class="room-row__sep" aria-hidden="true">·</span>
    <span>{gamesLabel(room)}</span>
    <span class="room-row__status room-row__status--below">{@render status()}</span>
  {/snippet}
  {#snippet trailing()}
    <span class="room-row__status room-row__status--beside">{@render status()}</span>
    <span class="room-row__action">
      <span class="room-row__action-label">{actionLabel}</span>
      <ChevronRight aria-hidden="true" />
    </span>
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
