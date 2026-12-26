<script lang="ts">
  import type { WhoAmIAction } from "@partyround/game-who-am-i";
  import CreateRoleView from "./create-role-view.svelte";

  type Props = {
    sendGame: (action: WhoAmIAction) => void;
  };

  let { sendGame }: Props = $props();

  // Stands in for the session: a written role comes back in the next snapshot.
  let submitted = $state(false);

  function write(name: string) {
    sendGame({ _tag: "WriteRole", name });
    submitted = true;
  }
</script>

<CreateRoleView {submitted} isSending={false} onWrite={write} />
