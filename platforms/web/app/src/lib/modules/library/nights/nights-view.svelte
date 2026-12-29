<script lang="ts">
  import { Plus } from "@lucide/svelte";
  import { AsyncResult } from "effect/reactivity";
  import { Alert, LoadingState } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import type { GameNight } from "@partyround/protocol-library";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import * as m from "$lib/paraglide/messages";
  import PageHeader from "../page-header.svelte";
  import NightCard from "./night-card.svelte";

  type Props = {
    nights: AsyncResult.AsyncResult<ReadonlyArray<GameNight>, unknown>;
    onRetry: () => void;
  };

  let { nights, onRetry }: Props = $props();

  const list = $derived(AsyncResult.isSuccess(nights) ? nights.value : []);
</script>

<div class="nights">
  <PageHeader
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
  </PageHeader>

  {#if AsyncResult.isFailure(nights)}
    <Alert>
      {m.nights_load_failed()}
      <Button variant="link" onclick={onRetry}>{m.dashboard_rooms_retry()}</Button>
    </Alert>
  {:else if AsyncResult.isInitial(nights)}
    <DelayedLoading>
      <LoadingState>{m.library_loading()}</LoadingState>
    </DelayedLoading>
  {:else if list.length === 0}
    <section class="nights__empty">
      <h2>{m.nights_empty_title()}</h2>
      <p>{m.nights_empty_body()}</p>
      <Button href="/app/nights/new" variant="secondary">{m.nights_new()}</Button>
    </section>
  {:else}
    <ul class="nights__grid">
      {#each list as night (night.id)}
        <li><NightCard {night} /></li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .nights {
    display: grid;
    gap: var(--space-6);
    width: min(100%, calc(var(--app-shell-max-width, 72rem) + 2 * var(--app-shell-gutter, 1rem)));
    margin-inline: auto;
    padding: var(--space-6) var(--app-shell-gutter, 1rem) var(--space-16);
  }

  .nights__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .nights__empty {
    display: grid;
    gap: var(--space-3);
    justify-items: start;
    padding: var(--space-6);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
  }

  .nights__empty h2,
  .nights__empty p {
    margin: 0;
  }

  .nights__empty h2 {
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
  }

  .nights__empty p {
    color: var(--color-foreground-muted);
  }

  @media (min-width: 960px) {
    .nights {
      padding-top: var(--space-10);
    }
  }
</style>
