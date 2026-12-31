<script lang="ts">
  import { amountWithin, boardActions, BID_WINDOW_MS, type BoardAction, type BoardModel } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { Countdown, haptic } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import { bidName } from "../name";
  import AmountField from "../parts/amount-field.svelte";
  import PhaseFrame from "../parts/phase-frame.svelte";

  type Props = {
    model: Extract<BoardModel, { readonly _tag: "Bidding" }>;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

  let amountText = $state("");
  const amount = $derived(amountWithin(amountText, model.minBid, model.maxBid));
  const total = $derived(model.bidders.length + model.waiting.length);
  const bidCount = $derived(m.game_board_bid_count({ done: model.bidders.length, total }));

  function bid() {
    if (amount === null) return;
    haptic("commit");
    onAction(boardActions.bid(amount));
  }

  function pass() {
    haptic("select");
    onAction(boardActions.passBid());
  }
</script>

<PhaseFrame
  title={m.game_board_bid_title({ bid: bidName() })}
  detail={m.game_board_bid_copy({ theme: model.intro.theme, value: model.intro.value })}
  isHost={model.role === "host"}
  scores={model.scores}
>
  {#snippet aside()}
    <Countdown
      deadline={model.closesAt}
      windowMs={BID_WINDOW_MS}
      label={m.game_board_time_left()}
    />
  {/snippet}
  {#if model.canBid}
    <!-- The amount, what it may be under it, and how many have bid on the label's line. -->
    <AmountField
      id="board-bid"
      label={m.game_board_bid_amount()}
      help={model.minBid === model.maxBid
        ? m.game_board_bid_only({ amount: model.minBid })
        : m.game_board_bid_range({ min: model.minBid, max: model.maxBid })}
      count={bidCount}
      placeholder={String(model.minBid)}
      bind:value={amountText}
      submitLabel={m.game_board_bid_place()}
      canSubmit={!isSending && amount !== null}
      onSubmit={bid}
    />
  {:else if model.ownBid !== null}
    <p class="bid__note">
      {model.ownBid.amount === null
        ? m.game_board_bid_passed()
        : m.game_board_bid_placed({ amount: model.ownBid.amount })}
    </p>
  {/if}
  {#if !model.canBid}<p class="bid__note">{bidCount}</p>{/if}
  {#snippet actions()}
    {#if model.canBid}
      <Button variant="outline" disabled={isSending} onclick={pass}>{m.game_board_bid_pass()}</Button>
    {/if}
  {/snippet}
</PhaseFrame>

<style>

  .bid__note {
    margin: 0;
    color: var(--color-foreground-muted);
  }
</style>
