<script lang="ts">
  import { setActionsContext } from "$lib/modules/game";
  import type { WsClient } from "$lib/core";
  import GuessRoleView from "../guess-role-view.svelte";

  interface Props {
    sendAction: (action: string, payload: unknown) => void;
  }

  let { sendAction }: Props = $props();

  const mockClient: WsClient = {
    sendAction,
    onEntity: () => () => {},
    close: () => {},
  };

  setActionsContext(mockClient);
</script>

<GuessRoleView />
