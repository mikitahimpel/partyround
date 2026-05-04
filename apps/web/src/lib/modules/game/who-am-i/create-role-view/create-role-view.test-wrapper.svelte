<script lang="ts">
  import { setActionsContext, setPlayersContext } from "$lib/modules/game/core";
  import CreateRoleView from "./create-role-view.svelte";

  export let sendAction: (action: string, payload: unknown) => void = () => {};
  export let userId = "test-user";

  setActionsContext({ sendAction });
  setPlayersContext({ userId, collection: { list: [] } as any });
</script>

<CreateRoleView />
