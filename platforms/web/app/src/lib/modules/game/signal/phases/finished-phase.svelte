<script lang="ts">
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import type { Placing, SignalAction, SignalModel } from "@partyround/game-signal";
  import { Button } from "@partyround/ui/button";
  import { FinishedPhase, type RankedStanding } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import { haptic } from "$lib/modules/game/core";

  type Props = {
    model: Extract<SignalModel, { readonly _tag: "Finished" }>;
    isHost: boolean;
    isSending: boolean;
    onAction: (action: SignalAction) => void;
  };

  let { model, isHost, isSending, onAction }: Props = $props();

  const FIRST_PLACE = 1;

  const winners = $derived(model.standings.filter((placing) => placing.rank === FIRST_PLACE));

  const title = $derived(
    winners.length === 1
      ? m.game_signal_finished_winner({ name: winners[0]?.player.name ?? "" })
      : m.game_signal_finished_tie({ names: winners.map((winner) => winner.player.name).join(" & ") }),
  );

  // The game ranks the players itself, ties included, so the podium takes its ranks as they are.
  const toStanding = (placing: Placing): RankedStanding => ({
    id: placing.player.id,
    name: placing.player.name,
    score: placing.points,
    rank: placing.rank,
    isYou: placing.player.isYou,
  });

  const standings = $derived(model.standings.map(toStanding));

  function playAgain() {
    haptic("commit");
    onAction({ _tag: "PlayAgain" });
  }
</script>

<FinishedPhase
  kicker={m.game_signal_finished_kicker()}
  {title}
  subtitle={m.game_signal_finished_copy({ deck: model.deck.title })}
  {standings}
  actions={isHost ? playAgainAction : undefined}
/>

{#snippet playAgainAction()}
  <Button size="lg" disabled={isSending} onclick={playAgain}>
    <RotateCcw />
    {m.game_signal_play_again_button()}
  </Button>
{/snippet}
