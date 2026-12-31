<script lang="ts">
  import { TriangleAlert } from "@lucide/svelte";
  import { Exit } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import { loadPackAtom, packsAtom, roomAtom } from "@partyround/client-session";
  import type { Pack } from "@partyround/protocol-library";
  import type { GameModeId } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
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
  import PackPreviewSheet from "./pack-preview-sheet.svelte";
  import ReadyPackRows from "./ready-pack-rows.svelte";
  import { readyPacksFor } from "./ready-packs";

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

  const countOf = (pack: Pack) => {
    const summary = summaryOf(pack);
    return packSizeLabel(summary.count, summary.unit);
  };
</script>

<Section
  title={m.ready_packs_title()}
  description={m.ready_packs_description()}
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
    <ReadyPackRows
      packs={list}
      sizeOf={countOf}
      busy={loadPack.isRunning}
      onPreview={(pack) => (previewing = pack)}
      onPlay={play}
    />
  </StateFrame>
</Section>

<PackPreviewSheet
  pack={previewing}
  size={previewing ? countOf(previewing) : ""}
  busy={loadPack.isRunning}
  onPlay={play}
  onClose={() => (previewing = null)}
/>

