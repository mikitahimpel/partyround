<script lang="ts">
  import { setActionsContext } from "$lib/modules/game/core";
  import type { WsClient } from "$lib/core";
  import GuessRoleView from "./guess-role-view.svelte";

  type Props = {
    sendAction: (action: string, payload: unknown) => void;
  };
  const props: Props = $props();

  const mockClient: WsClient = {
    sendAction: props.sendAction,
    onEntity: () => () => {},
    close: () => {},
  };

  setActionsContext(mockClient);
</script>

<GuessRoleView />
