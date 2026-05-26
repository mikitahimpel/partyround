<script lang="ts">
  import { GameTestHarness, type GameTestSeed } from "$lib/testing";
  import WhoAmIGame from "./who-am-i-game.svelte";

  type Props = {
    status: string;
    isAdmin?: boolean;
    seed?: GameTestSeed;
    sendAction?: (action: string, payload: unknown) => void;
  };

  let { status, isAdmin = false, seed = {}, sendAction = () => {} }: Props = $props();
</script>

<GameTestHarness {seed} {sendAction}>
  <WhoAmIGame {status} {isAdmin} />
</GameTestHarness>
