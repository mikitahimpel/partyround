<script lang="ts">
  import { TriangleAlert } from "@lucide/svelte";
  import { Exit } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { loadPackAtom, packsAtom, roomAtom } from "@partyround/client-session";
  import type { Pack } from "@partyround/protocol-library";
  import type { GameModeId } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { EmptyState } from "@partyround/ui/empty-state";
  import { Section } from "@partyround/ui/section";
  import { Skeleton } from "@partyround/ui/skeleton";
  import { StateFrame, type FrameStatus } from "@partyround/ui/state-frame";
  import { toast } from "@partyround/ui/toast";
  import { LOADING_REVEAL_DELAY_MS } from "$lib/components/delayed-loading";
  import { causeMessage } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { Mark } from "$lib/components/mark";
  import { summaryOf } from "../pack-draft";
  import { packSizeLabel } from "../pack-size";
  import PackQuestions from "../questions/pack-questions.svelte";
  import { previewQuestionsOf, readyPacksFor } from "./ready-packs";

  type Props = { roomCode: string; gameId: GameModeId };

  let { roomCode, gameId }: Props = $props();

  const registry = getAtomRegistry();
  const packs = $derived(fromAtom(packsAtom(gameId)));
  const loadPack = useAtomAction(loadPackAtom);

  const result = $derived(packs.current);
  const list = $derived(
    AsyncResult.isSuccess(result) ? readyPacksFor(result.value, getLocale()) : [],
  );
  const status: FrameStatus = $derived.by(() => {
    if (AsyncResult.isFailure(result)) return "error";
    if (AsyncResult.isInitial(result)) return "loading";
    return list.length === 0 ? "empty" : "ready";
  });

  let previewing = $state<Pack | null>(null);
  const previewOpen = $derived(previewing !== null);

  function closePreview(open: boolean) {
    if (!open) previewing = null;
  }

  // The room applies the pack at once and moves on to the game, as the AI's questions do.
  async function play(pack: Pack) {
    const exit = await loadPack.trigger({ params: { code: roomCode }, payload: { packId: pack.id } });
    if (Exit.isFailure(exit)) {
      toast.error(causeMessage(exit.cause, m.library_request_failed()));
      return;
    }
    previewing = null;
    registry.refresh(roomAtom(roomCode));
  }

  function playPreviewed() {
    if (previewing) void play(previewing);
  }

  const countOf = (pack: Pack) => {
    const summary = summaryOf(pack);
    return packSizeLabel(summary.count, summary.unit);
  };
</script>

<Section
  title={m.ready_packs_title()}
  description={m.ready_packs_description()}
  body="list"
  class="ready-packs"
>
  {#snippet media()}<Mark name={gameId} size="var(--space-10)" />{/snippet}
  <StateFrame {status} loadingDelayMs={LOADING_REVEAL_DELAY_MS} loadingLabel={m.library_loading()}>
    {#snippet loading()}
      <div class="ready-packs__row">
        <Skeleton height="var(--control-height-md)" radius="var(--control-radius)" />
      </div>
    {/snippet}
    {#snippet empty()}
      <EmptyState layout="row" title={m.ready_packs_empty()}>
        {#snippet action()}
          <Button href="/app/library/new?game={gameId}" variant="secondary">
            {m.room_pack_create()}
          </Button>
        {/snippet}
      </EmptyState>
    {/snippet}
    {#snippet error()}
      <EmptyState layout="row" tone="danger" title={m.library_load_failed()}>
        {#snippet media()}<TriangleAlert />{/snippet}
        {#snippet action()}
          <Button variant="secondary" onclick={() => registry.refresh(packsAtom(gameId))}>
            {m.dashboard_rooms_retry()}
          </Button>
        {/snippet}
      </EmptyState>
    {/snippet}
    <ul class="ready-packs__list">
      {#each list as pack (pack.id)}
        <li class="ready-packs__row">
          <span class="ready-packs__text">
            <span class="ready-packs__title">{pack.title}</span>
            <span class="ready-packs__meta">
              {countOf(pack)} · {pack.language.toUpperCase()}
              {#if pack.source === "built-in"}· {m.library_source_built_in()}{/if}
            </span>
          </span>
          <span class="ready-packs__actions">
            {#if previewQuestionsOf(pack).length > 0}
              <Button variant="secondary" size="sm" onclick={() => (previewing = pack)}>
                {m.ready_packs_preview()}
              </Button>
            {/if}
            <Button
              size="sm"
              disabled={loadPack.isRunning}
              onclick={() => play(pack)}
            >
              {m.ready_packs_play()}
            </Button>
          </span>
        </li>
      {/each}
    </ul>
  </StateFrame>
</Section>

<Dialog.Root open={previewOpen} onOpenChange={closePreview}>
  <Dialog.Content size="lg" closeLabel={m.ui_close()}>
    {#if previewing}
      <Dialog.Header>
        <Dialog.Title>{previewing.title}</Dialog.Title>
        <Dialog.Description>{countOf(previewing)}</Dialog.Description>
      </Dialog.Header>
      <PackQuestions questions={previewQuestionsOf(previewing)} />
      <Dialog.Footer>
        <Button disabled={loadPack.isRunning} onclick={playPreviewed}>
          {m.ready_packs_play_this()}
        </Button>
      </Dialog.Footer>
    {/if}
  </Dialog.Content>
</Dialog.Root>

<style>
  .ready-packs__list {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .ready-packs__row {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    min-height: var(--row-height);
    padding: var(--space-3) var(--card-padding);
  }

  .ready-packs__text {
    display: grid;
    flex: 1;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .ready-packs__title {
    overflow: hidden;
    font-weight: var(--font-weight-semibold);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ready-packs__meta {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .ready-packs__actions {
    display: flex;
    flex-shrink: 0;
    gap: var(--space-2);
  }
</style>
