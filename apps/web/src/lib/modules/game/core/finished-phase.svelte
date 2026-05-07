<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Scoreboard } from "$lib/modules/game/quiz";
  import Confetti from "$lib/ui/components/confetti.svelte";
  import type { Player } from "@partyround/schema";

  type Props = {
    players: ReadonlyArray<Player>;
  };

  let { players }: Props = $props();
</script>

<Confetti />
<section class="game-phase game-phase--finished">
  <div class="game-phase-header" aria-live="assertive">
    <div>
      <span class="public-kicker">Final</span>
      <h2>Game Over</h2>
      <p>The room is wrapped. Save the moment or open another lobby.</p>
    </div>
  </div>
  <Scoreboard entries={players.map((p) => ({
    name: p.userId, score: 0, correctCount: 0, totalCount: 0,
  }))} />
  <Button href="/app/dashboard" class="w-full" size="lg">Back to Dashboard</Button>
</section>
