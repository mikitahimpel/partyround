<script lang="ts">
  import { Exit } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    packsAtom,
    queueGameAtom,
    roomAtom,
    startSessionAtom,
  } from "@partyround/client-session";
  import type { GameModeId, Room } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { Sparkles } from "@lucide/svelte";
  import { Row, RowList } from "@partyround/ui/row";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import { toast } from "@partyround/ui/toast";
  import { Mark } from "$lib/components/mark";
  import { causeMessage } from "$lib/core";
  import { gameCatalog } from "$lib/modules/game-catalog";
  import * as m from "$lib/paraglide/messages";
  import NewQuizSheet from "./new-quiz-sheet.svelte";

  type Props = {
    room: Room;
    open?: boolean;
    /** The sheet's own Change button; a card that opens the sheet itself leaves it out. */
    withTrigger?: boolean;
  };

  let { room, open = $bindable(false), withTrigger = true }: Props = $props();

  const registry = getAtomRegistry();
  const startSession = useAtomAction(startSessionAtom);
  const queueGame = useAtomAction(queueGameAtom);
  const busy = $derived(startSession.isRunning || queueGame.isRunning);

  let newQuizOpen = $state(false);
  // svelte-ignore state_referenced_locally
  let gameId = $state<GameModeId>(room.mode);
  let packId = $state<string | null>(null);

  const modes = $derived(gameCatalog.map((game) => ({ value: game.id, label: game.name() })));
  const packs = $derived(fromAtom(packsAtom(gameId)));
  const list = $derived(AsyncResult.isSuccess(packs.current) ? packs.current.value : []);
  const emptyTitle = $derived(
    m.room_pack_empty_title({ game: gameCatalog.find((game) => game.id === gameId)?.name() ?? "" }),
  );

  function chooseMode(next: string) {
    gameId = next as GameModeId;
    packId = null;
  }

  // A new quiz is made in the room, in the AI sheet, which takes this sheet's place.
  function makeNewQuiz() {
    open = false;
    newQuizOpen = true;
  }

  // The next game starts in this room: the same code, players and TV; only the game changes.
  async function start() {
    if (packId === null || startSession.isRunning) return;
    const exit = await startSession.trigger({
      params: { code: room.code },
      payload: { gameId, packId },
    });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    registry.refresh(roomAtom(room.code));
    open = false;
  }

  // The game waits its turn at the end of the room's queue instead of starting now.
  async function addToQueue() {
    if (packId === null || busy) return;
    const exit = await queueGame.trigger({
      params: { code: room.code },
      payload: { gameId, packId },
    });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    registry.refresh(roomAtom(room.code));
    open = false;
  }
</script>

<!-- The next game, from the lobby: the mode, then a pack from the library or a new quiz, and
     Start. Everyone stays in the room. A bottom sheet on a phone. -->
<Dialog.Root bind:open>
  {#if withTrigger}
    <Dialog.Trigger>
      {#snippet child({ props })}
        <Button {...props} variant="outline" aria-label={m.next_game_title()}>
          {m.lobby_setup_change_short()}
        </Button>
      {/snippet}
    </Dialog.Trigger>
  {/if}
  <Dialog.Content size="md" closeLabel={m.ui_close()}>
    <Dialog.Header>
      <Dialog.Title>{m.next_game_title()}</Dialog.Title>
      <Dialog.Description>{m.next_game_description()}</Dialog.Description>
    </Dialog.Header>
    <Dialog.Body>
      {#if open}
        <div class="next-game">
          <SegmentedControl
            options={modes}
            value={gameId}
            width="fill"
            label={m.next_game_mode()}
            onValueChange={chooseMode}
          />
          <RowList label={m.next_game_packs()}>
            {#if gameId === "quiz"}
              <li class="next-game__pack">
                <button type="button" class="next-game__choice" onclick={makeNewQuiz}>
                  <span class="next-game__icon"><Sparkles aria-hidden="true" /></span>
                  <span class="next-game__title">{m.next_game_new_quiz()}</span>
                </button>
              </li>
            {/if}
            {#each list as pack (pack.id)}
              <li class="next-game__pack">
                <label class={["next-game__choice", packId === pack.id && "is-on"]}>
                  <input type="radio" name="next-game-pack" value={pack.id} bind:group={packId} />
                  <Mark name={gameId} size="var(--space-9)" />
                  <span class="next-game__title">{pack.title}</span>
                </label>
              </li>
            {:else}
              {#if AsyncResult.isSuccess(packs.current)}
                <Row title={emptyTitle} />
              {/if}
            {/each}
          </RowList>
        </div>
      {/if}
    </Dialog.Body>
    <Dialog.Footer class="next-game__footer">
      <Button variant="secondary" size="lg" disabled={packId === null || busy} onclick={addToQueue}>
        {m.next_game_queue()}
      </Button>
      <Button size="lg" disabled={packId === null || busy} onclick={start}>
        {m.next_game_start()}
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
<NewQuizSheet {room} bind:open={newQuizOpen} withTrigger={false} />

<style>
  /* The sheet's one decision spans its foot at the docked bar's button height. */
  :global(.next-game__footer > .btn) {
    --btn-height: var(--control-height-xl);
    flex: 1;
  }

  .next-game {
    display: grid;
    gap: var(--space-4);
  }

  .next-game__pack {
    list-style: none;
  }

  /* A pack is a choice: the whole row picks it, the chosen one lit. */
  .next-game__choice {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--row-height);
    padding: 0 var(--space-3);
    border-radius: var(--row-radius);
    cursor: pointer;
  }

  button.next-game__choice {
    width: 100%;
    color: inherit;
    font: inherit;
    text-align: start;
  }

  .next-game__icon {
    display: grid;
    flex: none;
    place-items: center;
    width: var(--space-9);
    height: var(--space-9);
  }

  .next-game__choice.is-on {
    background: var(--color-accent-soft);
  }

  .next-game__choice input {
    accent-color: var(--color-accent);
  }

  /* A long title takes two lines, then an ellipsis. */
  .next-game__title {
    display: -webkit-box;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-weight: var(--font-weight-semibold);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
</style>
