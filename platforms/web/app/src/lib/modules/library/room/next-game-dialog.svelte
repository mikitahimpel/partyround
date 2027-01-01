<script lang="ts">
  import { Exit } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { Eye, Sparkles } from "@lucide/svelte";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    packsAtom,
    queueGameAtom,
    roomAtom,
    startSessionAtom,
  } from "@partyround/client-session";
  import type { Pack } from "@partyround/protocol-library";
  import type { GameModeId, Room } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import { Skeleton } from "@partyround/ui/skeleton";
  import { toast } from "@partyround/ui/toast";
  import { Mark } from "$lib/components/mark";
  import { causeMessage } from "$lib/core";
  import { gameCatalog } from "$lib/modules/game-catalog";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { summaryOf } from "../pack-draft";
  import { packSizeLabel } from "../pack-size";
  import NewPackSheet from "./new-pack-sheet.svelte";
  import NewQuizSheet from "./new-quiz-sheet.svelte";
  import PackPreviewSheet from "./pack-preview-sheet.svelte";
  import { previewQuestionsOf } from "./ready-packs";

  type Props = {
    room: Room;
    open?: boolean;
    /** The sheet's own Change button; a card that opens the sheet itself leaves it out. */
    withTrigger?: boolean;
  };

  let { room, open = $bindable(false), withTrigger = true }: Props = $props();

  // Rows a list shows while its packs are still on the way, at the packs' own row height.
  const SKELETON_ROWS = 4;

  // What the AI makes for each game, in a sheet of its own that opens in the room.
  const CREATE_LABEL = {
    quiz: m.next_game_create_quiz,
    board: m.next_game_create_board,
    "who-am-i": m.next_game_create_roles,
  } as const satisfies Record<GameModeId, () => string>;

  const registry = getAtomRegistry();
  const startSession = useAtomAction(startSessionAtom);
  const queueGame = useAtomAction(queueGameAtom);
  const busy = $derived(startSession.isRunning || queueGame.isRunning);

  let newQuizOpen = $state(false);
  let newBoardOpen = $state(false);
  let newRolesOpen = $state(false);
  let previewing = $state<Pack | null>(null);
  // svelte-ignore state_referenced_locally
  let gameId = $state<GameModeId>(room.mode);
  let packId = $state<string | null>(null);

  const modes = $derived(gameCatalog.map((game) => ({ value: game.id, label: game.name() })));
  const packs = $derived(fromAtom(packsAtom(gameId)));
  const loaded = $derived(AsyncResult.isSuccess(packs.current));
  const list = $derived(AsyncResult.isSuccess(packs.current) ? packs.current.value : []);
  const emptyTitle = $derived(
    m.room_pack_empty_title({ game: gameCatalog.find((game) => game.id === gameId)?.name() ?? "" }),
  );

  // Every game's packs load when the sheet opens and stay, so switching tabs finds them there.
  $effect(() => {
    if (!open) return;
    const unmounts = gameCatalog.map((game) => registry.mount(packsAtom(game.id)));
    return () => unmounts.forEach((unmount) => unmount());
  });

  // Two packs of one name are told apart by the day each was last changed.
  const repeatedTitles = $derived.by(() => {
    const seen = new Set<string>();
    const repeated = new Set<string>();
    for (const pack of list) {
      if (seen.has(pack.title)) repeated.add(pack.title);
      seen.add(pack.title);
    }
    return repeated;
  });

  function sizeOf(pack: Pack) {
    const summary = summaryOf(pack);
    return packSizeLabel(summary.count, summary.unit);
  }

  function metaOf(pack: Pack) {
    const parts = [sizeOf(pack), pack.language.toUpperCase()];
    if (repeatedTitles.has(pack.title)) {
      const changed = new Date(pack.updatedAt).toLocaleDateString(getLocale(), {
        day: "numeric",
        month: "short",
      });
      parts.push(changed);
    }
    return parts.join(" · ");
  }

  function chooseMode(next: string) {
    gameId = next as GameModeId;
    packId = null;
  }

  // The AI sheet for the game takes this sheet's place.
  function makeNewPack() {
    open = false;
    if (gameId === "quiz") newQuizOpen = true;
    if (gameId === "board") newBoardOpen = true;
    if (gameId === "who-am-i") newRolesOpen = true;
  }

  // The preview ends in a choice: it picks the pack here, and Start stays the sheet's decision.
  function pickPreviewed(pack: Pack) {
    packId = pack.id;
    previewing = null;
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

<!-- The next game, from the lobby: the mode, a new pack made with AI or one from the library,
     and Start. Everyone stays in the room. On a phone the sheet keeps one height whatever the
     list holds: its header, tabs and Start never move, and only the packs scroll. -->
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
  <Dialog.Content size="md" closeLabel={m.ui_close()} class="next-game-sheet">
    <Dialog.Header>
      <Dialog.Title>{m.next_game_title()}</Dialog.Title>
      <Dialog.Description>{m.next_game_description()}</Dialog.Description>
    </Dialog.Header>
    <Dialog.Body class="next-game-sheet__body">
      {#if open}
        <div class="next-game__top">
          <SegmentedControl
            options={modes}
            value={gameId}
            width="fill"
            label={m.next_game_mode()}
            onValueChange={chooseMode}
          />
          <Button variant="secondary" size="lg" class="next-game__create" onclick={makeNewPack}>
            <Sparkles aria-hidden="true" />{CREATE_LABEL[gameId]()}
          </Button>
          <h3 class="next-game__heading">{m.next_game_from_library()}</h3>
        </div>
        <ul class="next-game__list" aria-label={m.next_game_from_library()}>
          {#if !loaded}
            {#each { length: SKELETON_ROWS } as _, index (index)}
              <li class="next-game__pack next-game__pack--skeleton">
                <Skeleton height="var(--row-height)" radius="var(--row-radius)" />
              </li>
            {/each}
          {:else}
            {#each list as pack (pack.id)}
              <li class="next-game__pack">
                <label class={["next-game__choice", packId === pack.id && "is-on"]}>
                  <input type="radio" name="next-game-pack" value={pack.id} bind:group={packId} />
                  <Mark name={gameId} size="var(--space-9)" />
                  <span class="next-game__text">
                    <span class="next-game__title">{pack.title}</span>
                    <span class="next-game__meta">{metaOf(pack)}</span>
                  </span>
                </label>
                {#if previewQuestionsOf(pack).length > 0}
                  <Button
                    variant="secondary"
                    size="icon"
                    class="next-game__peek"
                    aria-label={m.next_game_peek({ title: pack.title })}
                    title={m.next_game_peek_short()}
                    onclick={() => (previewing = pack)}
                  >
                    <Eye />
                  </Button>
                {/if}
              </li>
            {:else}
              <li class="next-game__empty">{emptyTitle}</li>
            {/each}
          {/if}
        </ul>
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
<NewPackSheet {room} game="board" bind:open={newBoardOpen} />
<NewPackSheet {room} game="who-am-i" bind:open={newRolesOpen} />
<PackPreviewSheet
  pack={previewing}
  size={previewing ? sizeOf(previewing) : ""}
  busy={false}
  actionLabel={m.next_game_pick_this()}
  onPlay={pickPreviewed}
  onClose={() => (previewing = null)}
/>

<style>
  /* On a phone the sheet keeps one height whatever the tab holds, so switching tabs or loading
     moves nothing. */
  @media (max-width: 479px) {
    :global(.ui-dialog.next-game-sheet) {
      height: 88svh;
    }
  }

  /* The tabs and the create action stay put; only the list under them scrolls. */
  :global(.next-game-sheet__body) {
    overflow: hidden;
  }

  /* The sheet's one decision spans its foot at the docked bar's button height. */
  :global(.next-game__footer > .btn) {
    --btn-height: var(--control-height-xl);
    flex: 1;
  }

  .next-game__top {
    display: grid;
    flex: none;
    gap: var(--space-4);
    padding-block-end: var(--space-2);
  }

  /* Making a new pack is an action, not a pack: a full-width capsule above the library. */
  :global(.next-game__create) {
    width: 100%;
  }

  .next-game__heading {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-footnote);
    font-weight: var(--font-weight-semibold);
  }

  .next-game__list {
    display: grid;
    flex: 1;
    align-content: start;
    gap: var(--space-1);
    min-height: 0;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .next-game__pack {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    list-style: none;
  }

  .next-game__pack--skeleton {
    display: block;
  }

  /* A pack is a choice: a tap on its row picks it, the chosen one lit. */
  .next-game__choice {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
    min-height: var(--row-height);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--row-radius);
    cursor: pointer;
  }

  .next-game__choice.is-on {
    background: var(--color-accent-soft);
  }

  .next-game__choice input {
    accent-color: var(--color-accent);
  }

  .next-game__text {
    display: grid;
    flex: 1;
    gap: var(--space-0_5);
    min-width: 0;
  }

  /* A long title takes two lines, then an ellipsis; it breaks between words, never inside one. */
  .next-game__title {
    display: -webkit-box;
    min-width: 0;
    overflow: hidden;
    font-weight: var(--font-weight-semibold);
    hyphens: none;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  .next-game__meta {
    overflow: hidden;
    color: var(--color-foreground-muted);
    font-size: var(--text-footnote);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* What's inside: a round 44px button of its own, apart from the row's choice. */
  :global(.next-game__peek) {
    flex: none;
    --btn-height: var(--control-height-lg);
    border-radius: var(--pill-radius);
  }

  .next-game__empty {
    padding: var(--space-3);
    color: var(--color-foreground-muted);
    list-style: none;
  }
</style>
