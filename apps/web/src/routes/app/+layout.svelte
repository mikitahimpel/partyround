<script lang="ts">
  import { provideCommonServiceClient, provideCommonServiceQueryClient } from "$lib/infra/api";
  import { authClient } from "$lib/infra/auth";
  import { beforeNavigate, goto } from "$app/navigation";
  import { onMount } from "svelte";

  let { children } = $props();

  provideCommonServiceClient();
  provideCommonServiceQueryClient();
</script>

<div class="grid h-svh grid-rows-[auto_1fr]">
  <main class="overflow-y-auto">
    {@render children()}
  </main>
</div>
