<script lang="ts">
  import { provideGameServiceClient, provideGameServiceQueryClient } from "$lib/infra/api";

  let { children } = $props();

  provideGameServiceClient();
  provideGameServiceQueryClient();
</script>

{@render children()}
