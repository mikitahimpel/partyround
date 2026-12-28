<script lang="ts">
  import RoomCreateForm from "./room-create-form.svelte";
  import type { GameModeId, QuizTeamMode } from "@partyround/schema";

  let mode = $state<GameModeId>("who-am-i");
  let maxPlayers = $state(8);
  let teamMode = $state<QuizTeamMode>("ffa");
</script>

<RoomCreateForm
  {mode}
  {maxPlayers}
  {teamMode}
  onModeChange={(next) => (mode = next)}
  onMaxPlayersChange={(next) => (maxPlayers = next)}
  onTeamModeChange={(next) => (teamMode = next)}
/>
