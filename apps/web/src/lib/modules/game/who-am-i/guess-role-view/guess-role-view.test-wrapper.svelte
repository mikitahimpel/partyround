<script lang="ts">
  import type { WhoAmIAction } from "@partyround/game-who-am-i";
  import GuessRoleView from "./guess-role-view.svelte";

  type Props = {
    sendGame: (action: WhoAmIAction) => void;
  };

  let { sendGame }: Props = $props();
</script>

<GuessRoleView isSending={false} onGuess={(guess) => sendGame({ _tag: "Guess", guess })} />
