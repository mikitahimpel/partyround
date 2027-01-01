<script lang="ts">
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import {
    boardActions,
    type BoardAction,
    type BoardModel,
    type BoardReviewEntry,
    type Placing,
  } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import {
    FinishedPhase,
    haptic,
    type RankedStanding,
    WalkthroughEntry,
  } from "$lib/modules/game/core";
  import PastCellCard from "../parts/past-cell-card.svelte";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { boardName } from "../name";

  type Props = {
    model: Extract<BoardModel, { readonly _tag: "Finished" }>;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
    /** Every cell shown in the game, the latest first. */
    review?: ReadonlyArray<BoardReviewEntry>;
    /** Opens the walkthrough on arrival; /dev previews show it this way. */
    walkthroughOpen?: boolean;
  };

  let { model, isSending, onAction, review = [], walkthroughOpen = false }: Props = $props();

  // The walkthrough goes through the game from its first cell.
  const gameOrder = $derived([...review].reverse());

  // "Bob and Cara", «Bob и Cara»: the page's language joins the names.
  const namesOf = (names: ReadonlyArray<string>) =>
    new Intl.ListFormat(getLocale(), { type: "conjunction" }).format(names);

  const title = $derived(
    model.winners.length === 1
      ? m.game_board_finished_winner({ name: model.winners[0]?.name ?? "" })
      : m.game_board_finished_tie({ names: namesOf(model.winners.map((winner) => winner.name)) }),
  );

  const subtitle = $derived(
    model.final === null
      ? m.game_board_finished_no_final()
      : m.game_board_finished_copy({ answer: model.final.answer }),
  );

  // The game ranks the players itself, ties included, so the podium takes its ranks as they are.
  const toStanding = (placing: Placing): RankedStanding => ({
    id: placing.player.id,
    name: placing.player.name,
    score: placing.points,
    rank: placing.rank,
    isYou: placing.player.isYou,
  });

  function playAgain() {
    haptic("commit");
    onAction(boardActions.playAgain());
  }
</script>

<FinishedPhase
  kicker={boardName()}
  {title}
  {subtitle}
  standings={model.standings.map(toStanding)}
  body={gameOrder.length > 0 ? walkthrough : undefined}
  actions={model.isHost ? playAgainAction : undefined}
/>

{#snippet walkthrough()}
  <WalkthroughEntry count={gameOrder.length} initiallyOpen={walkthroughOpen}>
    {#each gameOrder as entry (entry.key)}
      <PastCellCard {entry} />
    {/each}
  </WalkthroughEntry>
{/snippet}

{#snippet playAgainAction()}
  <Button size="lg" disabled={isSending} onclick={playAgain}>
    <RotateCcw />
    {m.game_board_play_again()}
  </Button>
{/snippet}
