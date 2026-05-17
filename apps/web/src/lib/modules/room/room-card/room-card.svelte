<script lang="ts">
  import { ArrowRight, Users } from "@lucide/svelte";
  import * as Card from "$lib/ui/components/card";
  import RoomThumb from "../room-thumb/room-thumb.svelte";
  import type { Room } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    room: Room;
  };
  let { room }: Props = $props();

  const modeLabel = $derived(room.mode === "who-am-i" ? m.room_card_mode_whoami() : m.room_card_mode_quiz());
  const isFallback = $derived(room.status === "archived");
  const statusLabel = $derived(roomStatusLabel(room.status));

  function roomStatusLabel(status: Room["status"]) {
    if (status === "created") return m.room_card_status_ready();
    if (status === "active") return m.room_card_status_live();
    if (status === "completed") return m.room_card_status_completed();
    if (status === "archived") return m.room_card_status_archived();
    return m.room_card_status_open();
  }
</script>

<a href="/app/room/{room.code}" class="room-card-link">
  <Card.Root class="room-card room-card--{room.mode}">
    <Card.Header class="room-card__header">
      <div class="room-card__topline">
        <span class="room-card__chip"><i></i>{statusLabel}</span>
        <span class="room-card__mode">{modeLabel}</span>
      </div>
      <div class="room-card__identity">
        <RoomThumb code={room.code} mode={room.mode} fallback={isFallback} />
        <div class="room-card__copy">
          <Card.Title>{room.name}</Card.Title>
          <Card.Description>
            {m.room_card_code({ code: room.code })}
          </Card.Description>
        </div>
      </div>
    </Card.Header>
    <Card.Footer class="room-card__footer">
      <div class="room-card__players" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <span class="room-card__seats">
        <Users />
        {m.room_card_seats({ count: room.maxPlayers })}
      </span>
      <ArrowRight class="room-card__arrow" />
    </Card.Footer>
  </Card.Root>
</a>

<style>
  .room-card-link {
    display: block;
    color: inherit;
    border-radius: var(--radius);
    outline: none;
  }

  :global(.room-card) {
    --room-accent: #23b7d2;
    --room-accent-soft: rgba(35, 183, 210, 0.15);

    position: relative;
    min-height: 12.6rem;
    gap: 1.05rem;
    overflow: hidden;
    padding-block: 1.18rem;
    background:
      radial-gradient(circle at 95% 0%, var(--room-accent-soft), transparent 11rem),
      linear-gradient(180deg, rgba(255, 255, 255, 0.84), rgba(255, 255, 255, 0.62)),
      rgba(255, 255, 255, 0.72);
    transition:
      border-color 180ms ease,
      box-shadow 180ms ease,
      transform 180ms ease;
  }

  :global(.room-card--who-am-i) {
    --room-accent: #f5b700;
    --room-accent-soft: rgba(245, 183, 0, 0.15);
  }

  :global(.room-card--quiz) {
    --room-accent: #23b7d2;
    --room-accent-soft: rgba(35, 183, 210, 0.15);
  }

  :global(.room-card::before) {
    position: absolute;
    inset: 0 0 auto;
    height: 3px;
    pointer-events: none;
    content: "";
    background: linear-gradient(90deg, var(--room-accent), rgba(255, 106, 61, 0.72));
  }

  :global(.room-card::after) {
    position: absolute;
    top: -5rem;
    right: -4rem;
    width: 10rem;
    height: 10rem;
    pointer-events: none;
    content: "";
    background: radial-gradient(circle, var(--room-accent-soft), transparent 68%);
  }

  :global(.room-card:hover) {
    border-color: rgba(16, 16, 20, 0.18);
    box-shadow:
      0 30px 82px rgba(16, 16, 20, 0.14),
      inset 0 1px 0 rgba(255, 255, 255, 0.76);
    transform: translateY(-2px);
  }

  .room-card-link:focus-visible :global(.room-card) {
    border-color: rgba(16, 16, 20, 0.28);
    box-shadow:
      0 0 0 3px rgba(16, 16, 20, 0.08),
      0 30px 82px rgba(16, 16, 20, 0.14),
      inset 0 1px 0 rgba(255, 255, 255, 0.76);
  }

  .room-card-link:active :global(.room-card) {
    transform: translateY(0);
  }

  .room-card__topline,
  :global(.room-card__footer) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .room-card__topline {
    justify-content: space-between;
  }

  .room-card__identity {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.88rem;
    align-items: center;
    margin-top: 0.55rem;
  }

  .room-card__copy {
    min-width: 0;
  }

  .room-card__copy :global([data-slot="card-title"]) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .room-card__copy :global([data-slot="card-description"]) {
    margin-top: 0.25rem;
    overflow: hidden;
    color: rgba(16, 16, 20, 0.54);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .room-card__chip,
  .room-card__mode {
    display: inline-flex;
    align-items: center;
    min-height: 1.55rem;
    padding: 0.24rem 0.5rem;
    font-size: 0.68rem;
    font-weight: 780;
    line-height: 1;
    text-transform: uppercase;
    letter-spacing: 0;
    border-radius: 999px;
  }

  .room-card__chip {
    color: #0f766e;
    background: rgba(20, 184, 166, 0.12);
  }

  .room-card__chip i {
    width: 0.4rem;
    height: 0.4rem;
    margin-right: 0.34rem;
    background: currentcolor;
    border-radius: 999px;
    box-shadow: 0 0 0 3px rgba(20, 184, 166, 0.12);
  }

  .room-card__mode {
    color: rgba(16, 16, 20, 0.56);
    background: rgba(16, 16, 20, 0.055);
  }

  :global(.room-card__footer) {
    justify-content: space-between;
    color: rgba(16, 16, 20, 0.52);
    font-size: 0.78rem;
    font-weight: 700;
  }

  .room-card__seats {
    display: inline-flex;
    align-items: center;
    gap: 0.32rem;
    margin-left: auto;
  }

  .room-card__seats :global(svg),
  :global(.room-card__arrow) {
    width: 1rem;
    height: 1rem;
  }

  :global(.room-card__arrow) {
    color: rgba(16, 16, 20, 0.38);
  }

  .room-card__players {
    display: inline-flex;
    align-items: center;
  }

  .room-card__players span {
    width: 1.28rem;
    height: 1.28rem;
    background: #23b7d2;
    border: 2px solid rgba(255, 255, 255, 0.74);
    border-radius: 999px;
    box-shadow: 0 7px 14px rgba(16, 16, 20, 0.08);
  }

  .room-card__players span + span {
    margin-left: -0.38rem;
  }

  .room-card__players span:nth-child(2) {
    background: #f5d75c;
  }

  .room-card__players span:nth-child(3) {
    background: #ff6a3d;
  }

  @media (max-width: 640px) {
    .room-card__topline,
    :global(.room-card__footer) {
      flex-wrap: wrap;
    }

    .room-card__identity {
      grid-template-columns: auto minmax(0, 1fr);
    }

    :global(.room-card__footer) {
      align-items: flex-start;
    }

    .room-card__seats {
      margin-left: 0;
    }
  }
</style>
