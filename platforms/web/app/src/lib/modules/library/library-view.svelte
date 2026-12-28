<script lang="ts">
  import { Plus } from "@lucide/svelte";
  import { AsyncResult } from "effect/reactivity";
  import { Alert, LoadingState } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { SegmentedControl, type SegmentedOption } from "@partyround/ui/segmented-control";
  import type { Pack } from "@partyround/protocol-library";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import { GameModeId } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "./game-prop.svelte";
  import { gameLabel } from "./game-art";
  import PackCard from "./pack-card.svelte";
  import PageHeader from "./page-header.svelte";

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

  function chooseFilter(value: string) {
    onFilter(GameModeId.literals.find((gameId) => gameId === value));
  }
</script>

<div class="library">
  <PageHeader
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
  </PageHeader>

  <SegmentedControl
    {options}
    value={filter ?? ALL}
    label={m.library_filter_label()}
    onValueChange={chooseFilter}
    class="library__filter"
  />

  {#if AsyncResult.isFailure(packs)}
    <Alert>
      {m.library_load_failed()}
      <Button variant="link" onclick={onRetry}>{m.dashboard_rooms_retry()}</Button>
    </Alert>
  {:else if AsyncResult.isInitial(packs)}
    <DelayedLoading>
      <LoadingState>{m.library_loading()}</LoadingState>
    </DelayedLoading>
  {:else if list.length === 0}
    <section class="library__empty">
      <h2>{m.library_empty_title()}</h2>
      <p>{m.library_empty_body()}</p>
      <div class="library__starters">
        {#each GameModeId.literals as gameId (gameId)}
          <a class="library__starter" href="/app/library/new?game={gameId}">
            <GameProp {gameId} size="sm" />
            <span>{m.library_new_pack_for({ game: gameLabel(gameId) })}</span>
          </a>
        {/each}
      </div>
    </section>
  {:else}
    <ul class="library__grid">
      {#each list as pack (pack.id)}
        <li><PackCard {pack} /></li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .library {
    display: grid;
    gap: var(--space-6);
    width: min(100%, calc(var(--app-shell-max-width, 72rem) + 2 * var(--app-shell-gutter, 1rem)));
    margin-inline: auto;
    padding: var(--space-6) var(--app-shell-gutter, 1rem) var(--space-16);
  }

  .library :global(.library__filter) {
    justify-self: start;
    max-width: 100%;
    overflow-x: auto;
  }

  .library__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .library__empty {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-6);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
  }

  .library__empty h2 {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
  }

  .library__empty p {
    margin: 0;
    color: var(--color-foreground-muted);
  }

  .library__starters {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
    gap: var(--space-2);
  }

  .library__starter {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-2);
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-lg);
    transition: background-color var(--duration-fast) var(--ease-standard);
  }

  @media (hover: hover) and (pointer: fine) {
    .library__starter:hover {
      background: var(--color-surface-raised);
    }
  }

  @media (min-width: 960px) {
    .library {
      padding-top: var(--space-10);
    }
  }
</style>
