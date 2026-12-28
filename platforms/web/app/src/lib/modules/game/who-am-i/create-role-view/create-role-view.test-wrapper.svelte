<script lang="ts">
  import type { WhoAmIAction } from "@partyround/game-who-am-i";
  import CreateRoleView from "./create-role-view.svelte";

  type Props = {
    sendGame: (action: WhoAmIAction) => void;
    suggestions?: ReadonlyArray<string>;
  };

  let { sendGame, suggestions = ["Ada Lovelace", "Frida Kahlo"] }: Props = $props();
</script>

<CreateRoleView
  isSending={false}
  {suggestions}
  onWrite={(name) => sendGame({ _tag: "WriteRole", name })}
/>
