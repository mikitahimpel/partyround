<script lang="ts">
  import type { GameActionMessage } from "$lib/modules/game/core";
  import { setActionsContext } from "$lib/modules/game/core";
  import GuessRoleView from "./guess-role-view.svelte";

  export let sendGame: (action: GameActionMessage) => void = () => {};

  setActionsContext({ sendRoom: () => {}, sendGame });
</script>

<GuessRoleView />
