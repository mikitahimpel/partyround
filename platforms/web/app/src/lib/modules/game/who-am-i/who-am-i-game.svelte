<script lang="ts">
  import type { WhoAmIAction, WhoAmIModel } from "@partyround/game-who-am-i";
  import type { Player } from "@partyround/schema";
  import { FinishedPhase } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import RoleGrid from "./role-tile/role-grid.svelte";
  import WhoAmIGuessing from "./who-am-i-guessing.svelte";
  import WhoAmIRoundOver from "./who-am-i-round-over.svelte";
  import WhoAmIWriting from "./who-am-i-writing.svelte";
  import { finalStandings, makeTable, type WhoAmIStatus } from "./who-am-i-view";

  type Props = {
    status: WhoAmIStatus;
    model: WhoAmIModel;
    players: ReadonlyArray<Player>;
    userId: string;
    isAdmin: boolean;
    isSending: boolean;
    suggestRoles?: () => Promise<ReadonlyArray<string>>;
    onAction: (action: WhoAmIAction) => void;
  };

  let { status, model, players, userId, isAdmin, isSending, suggestRoles, onAction }: Props =
    $props();

  const table = $derived(makeTable(model, players, userId));
  const standings = $derived(
    finalStandings(table, {
      guessed: m.game_whoami_tile_guessed(),
      notGuessed: m.game_whoami_tile_not_guessed(),
    }),
  );
</script>

{#if status === "planning"}
  <WhoAmIWriting
    {table}
    {isSending}
    {suggestRoles}
    onWrite={(name) => onAction({ _tag: "WriteRole", name })}
  />
{:else if status === "playing"}
  <WhoAmIGuessing {table} {isSending} onGuess={(guess) => onAction({ _tag: "Guess", guess })} />
{:else if status === "round-ended"}
  <WhoAmIRoundOver
    {table}
    {isAdmin}
    {isSending}
    onNextRound={() => onAction({ _tag: "NextRound" })}
    onSkip={() => onAction({ _tag: "NextRound", early: true })}
  />
{:else}
  <FinishedPhase {standings}>
    {#snippet body()}
      <section class="who-cast" aria-labelledby="who-cast-title">
        <header class="who-cast__head">
          <h2 id="who-cast-title" class="who-cast__title">
            {m.game_whoami_finished_cast_title()}
          </h2>
          <p class="who-cast__copy">{m.game_whoami_finished_cast_copy()}</p>
        </header>
        <RoleGrid {table} settled={true} />
      </section>
    {/snippet}
  </FinishedPhase>
{/if}

<style>
  .who-cast {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-width: 0;
  }

  .who-cast__head {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .who-cast__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
    letter-spacing: var(--text-title-2--letter-spacing);
  }

  .who-cast__copy {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
</style>
