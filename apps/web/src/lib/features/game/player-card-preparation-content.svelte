<script lang="ts">
  import type { PlayerStatus } from "@who-am-i/core";

  const { status }: { status: PlayerStatus } = $props();
</script>

<span
  class:text-green-400={status === "ready"}
  class:text-red-400={status !== "ready"}
  class="text-md font-semibold"
  >{status === "ready" ? "Ready" : "Not ready"}</span
>
