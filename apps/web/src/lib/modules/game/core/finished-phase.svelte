<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Scoreboard } from "$lib/modules/game/quiz";
  import Confetti from "$lib/ui/components/confetti.svelte";
  import type { Player } from "@partyround/schema";
  import GamePhase from "./scaffold/game-phase.svelte";
  import GamePhaseHeader from "./scaffold/game-phase-header.svelte";
  import { PublicKicker } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    players: ReadonlyArray<Player>;
  };

  let { players }: Props = $props();
</script>

<Confetti />
<GamePhase status="finished" animate={false}>
  <GamePhaseHeader>
    <div aria-live="assertive">
      <PublicKicker>{m.game_finished_kicker()}</PublicKicker>
      <h2>{m.game_finished_title()}</h2>
      <p>{m.game_finished_subtitle()}</p>
    </div>
  </GamePhaseHeader>
  <Scoreboard entries={players.map((p) => ({
    name: p.userId, score: 0, correctCount: 0, totalCount: 0,
  }))} />
  <Button href="/app/dashboard" class="finished-phase__cta" size="lg">{m.game_finished_back_to_dashboard()}</Button>
</GamePhase>

<style>
  :global(.finished-phase__cta) {
    width: 100%;
  }
</style>
