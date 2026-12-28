<script lang="ts">
  import type { WhoAmIAction } from "@partyround/game-who-am-i";
  import GuessRoleView from "./guess-role-view.svelte";

  type Props = {
    sendGame: (action: WhoAmIAction) => void;
    isSending?: boolean;
  };

  let { sendGame, isSending = false }: Props = $props();
</script>

<GuessRoleView {isSending} onGuess={(guess) => sendGame({ _tag: "Guess", guess })} />
