<script lang="ts">
  import { setActionsContext } from "$lib/modules/game/core";
  import GuessRoleView from "./guess-role-view.svelte";

  export let sendAction: (action: string, payload: unknown) => void = () => {};

  setActionsContext({ sendAction });
</script>

<GuessRoleView />
