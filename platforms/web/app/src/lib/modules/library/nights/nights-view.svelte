<script lang="ts">
  import { CalendarPlus, Plus, TriangleAlert } from "@lucide/svelte";
  import { AsyncResult } from "effect/reactivity";
  import { Button } from "@partyround/ui/button";
  import { EmptyState } from "@partyround/ui/empty-state";
  import { Section } from "@partyround/ui/section";
  import { StateFrame, type FrameStatus } from "@partyround/ui/state-frame";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import type { GameNight } from "@partyround/protocol-library";
  import { LOADING_REVEAL_DELAY_MS } from "$lib/components/delayed-loading";
  import { rememberCount, skeletonPlan } from "$lib/core";
  import { ClaudeOffer } from "$lib/modules/claude";
  import * as m from "$lib/paraglide/messages";
  import TileGrid from "../tile-grid.svelte";
  import ExampleNightButton from "./example-night-button.svelte";
  import NightCard from "./night-card.svelte";

  type Props = {
    nights: AsyncResult.AsyncResult<ReadonlyArray<GameNight>, unknown>;
    onRetry: () => void;
  };

  let { nights, onRetry }: Props = $props();

  const list = $derived(AsyncResult.isSuccess(nights) ? nights.value : []);
  const status: FrameStatus = $derived.by(() => {
    if (AsyncResult.isFailure(nights)) return "error";
    if (AsyncResult.isInitial(nights)) return "loading";
    return list.length === 0 ? "empty" : "ready";
  });

  const SKELETON_TILES = 3;
  const COUNT_KEY = "nights";
  const skeleton = skeletonPlan(COUNT_KEY, SKELETON_TILES);

  $effect(() => {
    if (status === "ready" || status === "empty") rememberCount(COUNT_KEY, list.length);
  });
</script>

<AppPage>
  <AppPageHeader
    eyebrow={m.nights_eyebrow()}
    title={m.nights_title()}
    subtitle={m.nights_subtitle()}
    backHref="/app/dashboard"
    backLabel={m.room_layout_back_to_dashboard()}
  >
    {#snippet actions()}
      <Button href="/app/library" variant="secondary">{m.library_title()}</Button>
      <Button href="/app/nights/new">
        <Plus aria-hidden="true" />
        {m.nights_new()}
      </Button>
    {/snippet}
  </AppPageHeader>

  <StateFrame
    {status}
    loadingDelayMs={LOADING_REVEAL_DELAY_MS}
    loadingLabel={m.library_loading()}
    expectEmpty={skeleton.expectEmpty}
  >
    {#snippet loading()}
      <TileGrid minTile="18rem" loading skeletonCount={skeleton.count} />
    {/snippet}
    {#snippet error()}
      <Section>
        <EmptyState tone="danger" title={m.nights_load_failed()}>
          {#snippet media()}<TriangleAlert />{/snippet}
          {#snippet action()}
            <Button variant="secondary" onclick={onRetry}>{m.dashboard_rooms_retry()}</Button>
          {/snippet}
        </EmptyState>
      </Section>
    {/snippet}
    {#snippet empty()}
      <Section>
        <EmptyState title={m.nights_example_title()} description={m.nights_example_body()}>
          {#snippet media()}<CalendarPlus />{/snippet}
          {#snippet action()}
            <div class="nights__empty-actions">
              <ExampleNightButton />
              <Button href="/app/nights/new" variant="secondary">{m.nights_new()}</Button>
            </div>
          {/snippet}
        </EmptyState>
      </Section>
    {/snippet}
    <TileGrid minTile="18rem" count={list.length}>
      {#each list as night (night.id)}
        <li><NightCard {night} /></li>
      {/each}
    </TileGrid>
  </StateFrame>

  <ClaudeOffer />
</AppPage>

<style>
  .nights__empty-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    justify-content: center;
  }
</style>
