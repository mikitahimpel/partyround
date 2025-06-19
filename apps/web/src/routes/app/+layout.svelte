<script lang="ts">
  import Header from "$lib/components/header.svelte";
  import { provideCommonServiceClient, provideCommonServiceQueryClient } from "$lib/infra/api";

  let { children } = $props();

  provideCommonServiceClient();
  provideCommonServiceQueryClient();
</script>

<div class="grid h-svh grid-rows-[auto_1fr]">
  <Header />
  <main class="overflow-y-auto">
    {@render children()}
  </main>
</div>
