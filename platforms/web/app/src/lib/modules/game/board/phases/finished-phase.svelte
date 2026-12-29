<script lang="ts">
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import { boardActions, type BoardAction, type BoardModel, type Placing } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { FinishedPhase, haptic, type RankedStanding } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import { boardName } from "../name";

  type Props = {
    model: Extract<BoardModel, { readonly _tag: "Finished" }>;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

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
  actions={model.isHost ? playAgainAction : undefined}
/>

{#snippet playAgainAction()}
  <Button size="lg" disabled={isSending} onclick={playAgain}>
    <RotateCcw />
    {m.game_board_play_again()}
  </Button>
{/snippet}
