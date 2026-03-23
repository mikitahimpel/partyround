<script lang="ts">
  import { setActionsContext, setPlayersContext } from "$lib/modules/game";
  import type { WsClient } from "$lib/core";
  import CreateRoleView from "../create-role-view.svelte";

  interface Props {
    sendAction: (action: string, payload: unknown) => void;
    userId?: string;
  }

  let { sendAction, userId = "test-user" }: Props = $props();

  const mockClient: WsClient = {
    sendAction,
    onEntity: () => () => {},
    close: () => {},
  };

  setActionsContext(mockClient);
  setPlayersContext({ userId, collection: { list: [] } as any });
</script>

<CreateRoleView />
