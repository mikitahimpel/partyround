<script lang="ts">
  import { Exit } from "effect";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { loadPackAtom, packsAtom, roomAtom } from "@partyround/client-session";
  import type { Pack } from "@partyround/protocol-library";
  import type { Room } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import { toast } from "@partyround/ui/toast";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import PackPicker from "./pack-picker.svelte";

  type Props = { room: Room };

  let { room }: Props = $props();

  const registry = getAtomRegistry();
  const packs = $derived(fromAtom(packsAtom(room.mode)));
  const loadPack = useAtomAction(loadPackAtom);

  let open = $state(false);

  // A quiz plays its questions one by one, or as a topic grid («Сетка тем») of themes × prices.
  const ROUND_MODE_GRID = "grid";
  const ROUND_MODE_QUESTIONS = "questions";
  let roundMode = $state(ROUND_MODE_QUESTIONS);
  const roundModes = $derived([
    { value: ROUND_MODE_QUESTIONS, label: m.lobby_round_mode_questions() },
    { value: ROUND_MODE_GRID, label: m.lobby_round_mode_grid() },
  ]);
  const roundModeHint = $derived(
    roundMode === ROUND_MODE_GRID
      ? m.lobby_round_mode_grid_hint()
      : m.lobby_round_mode_questions_hint(),
  );

  const roundOf = (gameId: Room["mode"]) =>
    gameId === "quiz"
      ? { round: { gameId, settings: { topicGrid: roundMode === ROUND_MODE_GRID } } }
      : {};

  // The room records the loaded pack, so reloading it names the pack in every lobby row.
  async function load(pack: Pack) {
    const exit = await loadPack.trigger({
      params: { code: room.code },
      payload: { packId: pack.id, ...roundOf(room.mode) },
    });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    registry.refresh(roomAtom(room.code));
    open = false;
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Trigger>
    {#snippet child({ props })}
      <Button {...props} variant="outline">
        <span class="setup-trigger__long">{m.lobby_setup_change()}</span>
        <span class="setup-trigger__short">{m.lobby_setup_change_short()}</span>
      </Button>
    {/snippet}
  </Dialog.Trigger>
  <Dialog.Content size="md" closeLabel={m.ui_close()}>
    <Dialog.Header>
      <Dialog.Title>{m.lobby_setup_title()}</Dialog.Title>
      <Dialog.Description>{m.lobby_setup_description()}</Dialog.Description>
    </Dialog.Header>
    <Dialog.Body>
      {#if open && room.mode === "quiz"}
        <div class="round-mode">
          <span class="round-mode__label">{m.lobby_setup_round_mode()}</span>
          <SegmentedControl
            options={roundModes}
            bind:value={roundMode}
            width="fill"
            label={m.lobby_setup_round_mode()}
          />
          <p class="round-mode__hint">{roundModeHint}</p>
        </div>
      {/if}
      {#if open}
        <PackPicker
          gameId={room.mode}
          packs={packs.current}
          busy={loadPack.isRunning}
          onLoad={load}
          onRetry={() => registry.refresh(packsAtom(room.mode))}
        />
      {/if}
    </Dialog.Body>
  </Dialog.Content>
</Dialog.Root>

<style>
  .round-mode {
    display: grid;
    gap: var(--space-2);
  }

  .round-mode__label {
    font-weight: var(--font-weight-semibold);
  }

  .round-mode__hint {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .setup-trigger__short {
    display: none;
  }

  @media (max-width: 479px) {
    .setup-trigger__long {
      display: none;
    }

    .setup-trigger__short {
      display: inline;
    }
  }
</style>
