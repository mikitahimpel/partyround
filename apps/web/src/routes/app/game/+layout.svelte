<script lang="ts">
  import { provideORPC, provideORPCClient } from "$lib/infra/api";

  let { children } = $props();

  provideORPCClient();
  provideORPC();
</script>

{@render children()}
