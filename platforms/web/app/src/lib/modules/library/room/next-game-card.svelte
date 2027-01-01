<script lang="ts">
  import { Exit } from "effect";
  import { getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { roomAtom, startNextAtom } from "@partyround/client-session";
  import type { QueuedGame, Room } from "@partyround/schema";
  import { toast } from "@partyround/ui/toast";
  import { Mark } from "$lib/components/mark";
  import { causeMessage } from "$lib/core";
  import { gameCatalog } from "$lib/modules/game-catalog";
  import RoomQueue from "./room-queue.svelte";
  import { Button } from "@partyround/ui/button";
  import { Section } from "@partyround/ui/section";
  import { Prop } from "$lib/components/prop";
  import * as m from "$lib/paraglide/messages";
  import NextGameDialog from "./next-game-dialog.svelte";

  type Props = {
    room: Room;
    isHost: boolean;
    /** The room has played a game already: the card offers the next one, not the first. */
    played: boolean;
  };

  let { room, isHost, played }: Props = $props();

  let open = $state(false);

  const registry = getAtomRegistry();
  const startNext = useAtomAction(startNextAtom);

  const queue = $derived(room.queue ?? []);
  const next = $derived<QueuedGame | undefined>(queue[0]);
  const later = $derived(queue.slice(1));

  const gameName = (game: QueuedGame) =>
    gameCatalog.find((entry) => entry.id === game.gameId)?.name() ?? game.gameId;

  const title = $derived.by(() => {
    if (next !== undefined) return m.room_queue_next({ game: gameName(next) });
    return played ? m.room_next_game_title() : m.room_first_game_title();
  });
  const detail = $derived.by(() => {
    if (next !== undefined) return next.packTitle ?? m.room_queue_no_pack();
    return isHost ? m.room_next_game_detail_host() : m.room_next_game_detail_guest();
  });

  // The queue's next game starts in this room: the same code, players and TV.
  async function playNext() {
    if (startNext.isRunning) return;
    const exit = await startNext.trigger({ params: { code: room.code } });
    if (Exit.isFailure(exit)) toast.error(causeMessage(exit.cause, m.library_request_failed()));
    registry.refresh(roomAtom(room.code));
  }
</script>

<!-- Between games the room offers its next one: the host picks any game and pack in the Next
     game sheet; everyone else waits for it, seated. -->
<Section>
  <div class="next-game">
    <span class="next-game__prop">
      {#if next}
        <Mark name={next.gameId} size="var(--space-14)" />
      {:else}
        <Prop name="game-tray" size="sm" />
      {/if}
    </span>
    <div class="next-game__text">
      <h2 class="next-game__title">{title}</h2>
      <p class="next-game__detail">{detail}</p>
    </div>
  </div>
  {#if isHost && next}
    <Button
      size="lg"
      class="next-game__action"
      disabled={startNext.isRunning}
      aria-busy={startNext.isRunning}
      onclick={playNext}
    >
      {m.room_queue_start_next()}
    </Button>
    <Button variant="secondary" class="next-game__action" onclick={() => (open = true)}>
      {m.room_queue_other_game()}
    </Button>
  {:else if isHost}
    <Button size="lg" class="next-game__action" onclick={() => (open = true)}>
      {m.room_next_game_choose()}
    </Button>
  {/if}
  {#if isHost}<NextGameDialog {room} bind:open withTrigger={false} />{/if}
  {#if later.length > 0}
    <h3 class="next-game__later">{m.room_queue_later()}</h3>
    <RoomQueue {room} games={later} {isHost} />
  {/if}
</Section>

<style>
  .next-game {
    display: flex;
    gap: var(--space-4);
    align-items: center;
  }

  .next-game__prop {
    flex: none;
  }

  .next-game__text {
    display: grid;
    gap: var(--space-1);
    min-width: 0;
  }

  .next-game__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-headline);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-headline--line-height);
  }

  .next-game__detail {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  :global(.next-game__action) {
    width: 100%;
  }

  .next-game__later {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-caption--line-height);
  }
</style>
