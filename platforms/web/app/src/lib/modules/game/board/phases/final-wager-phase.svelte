<script lang="ts">
  import {
    amountWithin,
    boardActions,
    FINAL_WAGER_WINDOW_MS,
    type BoardAction,
    type BoardModel,
  } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Countdown, haptic } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import PhaseFrame from "../parts/phase-frame.svelte";

  type Props = {
    model: Extract<BoardModel, { readonly _tag: "FinalWager" }>;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

  let wagerText = $state("");
  const wager = $derived(amountWithin(wagerText, 0, model.maxWager));
  const wageredCount = $derived(
    m.game_board_final_wagered_count({ done: model.wagered.length, total: model.finalists.length }),
  );

  const detail = $derived(
    model.canWager
      ? m.game_board_final_wager_copy({ score: model.maxWager })
      : m.game_board_final_watch(),
  );

  function send() {
    if (wager === null) return;
    haptic("commit");
    onAction(boardActions.wager(wager));
  }
</script>

<PhaseFrame
  title={m.game_board_final_title({ theme: model.theme })}
  {detail}
  isHost={model.role === "host"}
  scores={model.scores}
>
  {#snippet aside()}
    <Countdown
      deadline={model.closesAt}
      windowMs={FINAL_WAGER_WINDOW_MS}
      label={m.game_board_time_left()}
    />
  {/snippet}
  {#if model.canWager}
    <Field
      id="board-wager"
      label={m.game_board_final_wager_label()}
      help={m.game_board_final_wager_range({ max: model.maxWager })}
    >
      {#snippet trailing()}{wageredCount}{/snippet}
      {#snippet children(attributes)}
        <Input {...attributes} class="amount-field" bind:value={wagerText} inputmode="numeric" />
      {/snippet}
    </Field>
  {:else if model.own !== null}
    <p class="final__note">{m.game_board_final_wager_sent({ amount: model.own.wager })}</p>
  {/if}
  {#if !model.canWager}<p class="final__note">{wageredCount}</p>{/if}
  {#snippet actions()}
    {#if model.canWager}
      <Button size="lg" disabled={isSending || wager === null} onclick={send}>
        {m.game_board_final_wager_send()}
      </Button>
    {/if}
  {/snippet}
</PhaseFrame>

<style>

  /* An amount is a few digits: the field is as wide as one, not the card. */
  :global(.amount-field) {
    max-width: min(100%, var(--amount-field-width));
  }
  .final__note {
    margin: 0;
    color: var(--color-foreground-muted);
  }
</style>
