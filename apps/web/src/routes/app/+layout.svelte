<script lang="ts">
  import { provideCommonServiceClient, provideCommonServiceQueryClient } from "$lib/infra/api";

  let { children } = $props();

  provideCommonServiceClient();
  provideCommonServiceQueryClient();
</script>

<div class="grid h-svh grid-rows-[auto_1fr] wrapper">
  <main class="overflow-y-auto">
    {@render children()}
  </main>
</div>

<style>
  .wrapper {
    background: linear-gradient(
      180deg,
      rgb(44, 44, 58) 0%,
      rgb(217, 119, 6) 100%
    );
  }
</style>