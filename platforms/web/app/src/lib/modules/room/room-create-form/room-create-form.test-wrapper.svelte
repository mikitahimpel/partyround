<script lang="ts">
  import RoomCreateForm from "./room-create-form.svelte";

  let maxPlayers = $state(8);
</script>

<RoomCreateForm {maxPlayers} onMaxPlayersChange={(next) => (maxPlayers = next)} />
