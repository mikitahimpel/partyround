<script lang="ts">
  import { setActionsContext, setPlayersContext } from "$lib/modules/game/core";
  import type { WsClient } from "$lib/core";
  import CreateRoleView from "./create-role-view.svelte";

  type Props = {
    sendAction: (action: string, payload: unknown) => void;
    userId?: string;
  };
  const props: Props = $props();

  const mockClient: WsClient = {
    sendAction: props.sendAction,
    onEntity: () => () => {},
    close: () => {},
  };

  setActionsContext(mockClient);
  setPlayersContext({ userId: props.userId ?? "test-user", collection: { list: [] } as any });
</script>

<CreateRoleView />
