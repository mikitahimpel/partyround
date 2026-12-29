<script lang="ts">
  import { Plus, TriangleAlert } from "@lucide/svelte";
  import { AsyncResult } from "effect/reactivity";
  import { Button } from "@partyround/ui/button";
  import { EmptyState } from "@partyround/ui/empty-state";
  import { Section } from "@partyround/ui/section";
  import { StateFrame, type FrameStatus } from "@partyround/ui/state-frame";
  import { SegmentedControl, type SegmentedOption } from "@partyround/ui/segmented-control";
  import type { Pack } from "@partyround/protocol-library";
  import { GameModeId } from "@partyround/schema";
  import { LOADING_REVEAL_DELAY_MS } from "$lib/components/delayed-loading";
  import { rememberCount, skeletonPlan } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "./game-prop.svelte";
  import { gameLabel } from "./game-art";
  import PackCard from "./pack-card.svelte";
  import TileGrid from "./tile-grid.svelte";
  import { AppPage, AppPageHeader } from "$lib/components/layout";

  const ALL = "all";

  type Props = {
    packs: AsyncResult.AsyncResult<ReadonlyArray<Pack>, unknown>;
    filter: GameModeId | undefined;
    onFilter: (gameId: GameModeId | undefined) => void;
    onRetry: () => void;
  };

  let { packs, filter, onFilter, onRetry }: Props = $props();

  const options: ReadonlyArray<SegmentedOption> = [
    { value: ALL, label: m.library_filter_all() },
    ...GameModeId.literals.map((gameId) => ({ value: gameId, label: gameLabel(gameId) })),
  ];

  const list = $derived(AsyncResult.isSuccess(packs) ? packs.value : []);
  const status: FrameStatus = $derived.by(() => {
    if (AsyncResult.isFailure(packs)) return "error";
    if (AsyncResult.isInitial(packs)) return "loading";
    return list.length === 0 ? "empty" : "ready";
  });

  const SKELETON_TILES = 3;
  const countKey = $derived(`library:${filter ?? ALL}`);
  const skeleton = $derived(skeletonPlan(countKey, SKELETON_TILES));

  $effect(() => {
    if (status === "ready" || status === "empty") rememberCount(countKey, list.length);
  });

  function chooseFilter(value: string) {
    onFilter(GameModeId.literals.find((gameId) => gameId === value));
  }
</script>

<AppPage>
  <AppPageHeader
    eyebrow={m.library_eyebrow()}
    title={m.library_title()}
    subtitle={m.library_subtitle()}
    backHref="/app/dashboard"
    backLabel={m.room_layout_back_to_dashboard()}
  >
    {#snippet actions()}
      <Button href="/app/nights" variant="secondary">{m.nights_title()}</Button>
      <Button href="/app/library/new{filter ? `?game=${filter}` : ''}">
        <Plus aria-hidden="true" />
        {m.library_new_pack()}
      </Button>
    {/snippet}
  </AppPageHeader>

  <div class="library__filter">
    <SegmentedControl
      {options}
      value={filter ?? ALL}
      label={m.library_filter_label()}
      onValueChange={chooseFilter}
    />
  </div>

  <StateFrame
    {status}
    loadingDelayMs={LOADING_REVEAL_DELAY_MS}
    loadingLabel={m.library_loading()}
    expectEmpty={skeleton.expectEmpty}
  >
    {#snippet loading()}
      <TileGrid minTile="20rem" loading skeletonCount={skeleton.count} />
    {/snippet}
    {#snippet error()}
      <Section>
        <EmptyState tone="danger" title={m.library_load_failed()}>
          {#snippet media()}<TriangleAlert />{/snippet}
          {#snippet action()}
            <Button variant="secondary" onclick={onRetry}>{m.dashboard_rooms_retry()}</Button>
          {/snippet}
        </EmptyState>
      </Section>
    {/snippet}
    {#snippet empty()}
      <Section title={m.library_empty_title()} description={m.library_empty_body()}>
        <TileGrid minTile="14rem" stretch>
          {#each GameModeId.literals as gameId (gameId)}
            <li>
              <a class="library__starter" href="/app/library/new?game={gameId}">
                <GameProp {gameId} size="sm" />
                <span>{m.library_new_pack_for({ game: gameLabel(gameId) })}</span>
              </a>
            </li>
          {/each}
        </TileGrid>
      </Section>
    {/snippet}
    <TileGrid minTile="20rem">
      {#each list as pack (pack.id)}
        <li><PackCard {pack} /></li>
      {/each}
    </TileGrid>
  </StateFrame>
</AppPage>

<style>
  /* The filter scrolls sideways on a narrow phone instead of squeezing its labels. */
  .library__filter {
    max-width: 100%;
    overflow-x: auto;
  }

  .library__starter {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-2);
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
    transition: background-color var(--duration-fast) var(--ease-standard);
  }

  @media (hover: hover) and (pointer: fine) {
    .library__starter:hover {
      background: var(--color-fill);
    }
  }
</style>
