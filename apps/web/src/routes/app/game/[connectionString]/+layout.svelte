<script lang="ts">
  import { page } from "$app/state";
  import { provideGameServiceClient, provideGameServiceQueryClient } from "$lib/infra/api";

  let { children } = $props();

  provideGameServiceClient(page.params.connectionString);
  provideGameServiceQueryClient();
</script>

{@render children()}
