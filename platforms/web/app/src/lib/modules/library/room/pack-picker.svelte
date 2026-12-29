<script lang="ts">
  import { TriangleAlert } from "@lucide/svelte";
  import { AsyncResult } from "effect/reactivity";
  import { Button } from "@partyround/ui/button";
  import { EmptyState } from "@partyround/ui/empty-state";
  import { Select } from "@partyround/ui/select";
  import { Skeleton } from "@partyround/ui/skeleton";
  import { StateFrame, type FrameStatus } from "@partyround/ui/state-frame";
  import type { Pack } from "@partyround/protocol-library";
  import type { GameModeId } from "@partyround/schema";
  import { LOADING_REVEAL_DELAY_MS } from "$lib/components/delayed-loading";
  import { Mark } from "$lib/components/mark";
  import * as m from "$lib/paraglide/messages";
  import { gameLabel } from "../game-art";

  type Props = {
    gameId: GameModeId;
    packs: AsyncResult.AsyncResult<ReadonlyArray<Pack>, unknown>;
    busy: boolean;
    onLoad: (pack: Pack) => void;
    onRetry: () => void;
  };

  let { gameId, packs, busy, onLoad, onRetry }: Props = $props();

  let chosen = $state("");

  const list = $derived(AsyncResult.isSuccess(packs) ? packs.value : []);
  const status: FrameStatus = $derived.by(() => {
    if (AsyncResult.isFailure(packs)) return "error";
    if (AsyncResult.isInitial(packs)) return "loading";
    return list.length === 0 ? "empty" : "ready";
  });

  function load() {
    const pack = list.find((candidate) => candidate.id === chosen);
    if (pack) onLoad(pack);
  }
</script>

<!-- One row in every state: the game's mark, then the picker, its skeleton, or a line and a
     button, all at the row height, so the lobby does not move when the packs arrive. -->
<StateFrame {status} loadingDelayMs={LOADING_REVEAL_DELAY_MS} loadingLabel={m.library_loading()}>
  {#snippet loading()}
    <div class="pack-picker">
      <Skeleton width="var(--space-10)" height="var(--space-10)" radius="var(--control-radius)" />
      <Skeleton height="var(--control-height-md)" radius="var(--control-radius)" />
      <Skeleton
        width="var(--space-16)"
        height="var(--control-height-md)"
        radius="var(--control-radius)"
      />
    </div>
  {/snippet}
  {#snippet empty()}
    <EmptyState layout="row" title={m.room_pack_empty_title({ game: gameLabel(gameId) })}>
      {#snippet media()}<Mark name={gameId} size="var(--space-10)" />{/snippet}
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
        <Button variant="secondary" onclick={onRetry}>{m.dashboard_rooms_retry()}</Button>
      {/snippet}
    </EmptyState>
  {/snippet}
  <div class="pack-picker">
    <Mark name={gameId} size="var(--space-10)" />
    <Select bind:value={chosen} aria-label={m.room_pack_choose_label()}>
      <option value="" disabled>{m.nights_pack_placeholder()}</option>
      {#each list as pack (pack.id)}
        <option value={pack.id}>{pack.title}</option>
      {/each}
    </Select>
    <Button variant="secondary" disabled={chosen === "" || busy} onclick={load}>
      {m.room_pack_load()}
    </Button>
  </div>
</StateFrame>

<style>
  .pack-picker {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--space-3);
    align-items: center;
    min-block-size: var(--row-height);
  }
</style>
