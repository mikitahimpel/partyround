<script lang="ts">
  import type { GameActionMessage } from "$lib/modules/game/core";
  import { setActionsContext, setPlayersContext } from "$lib/modules/game/core";
  import CreateRoleView from "./create-role-view.svelte";

  export let sendGame: (action: GameActionMessage) => void = () => {};
  export let userId = "test-user";

  setActionsContext({ sendRoom: () => {}, sendGame });
  setPlayersContext({ userId, collection: { list: [] } as any });
</script>

<CreateRoleView />
