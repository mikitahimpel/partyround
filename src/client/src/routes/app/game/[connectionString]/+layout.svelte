<script lang="ts">
  import { page } from "$app/state";
  import {
    provideGameServiceClient,
    provideGameServiceQueryClient,
  } from "$lib/infra/api";
  import { provideCacheInvalidator } from "$lib/infra/query";

  let { children } = $props();

  provideGameServiceClient(page.params.connectionString);
  provideGameServiceQueryClient();
  provideCacheInvalidator();
</script>

{@render children()}
