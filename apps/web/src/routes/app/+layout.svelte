<script lang="ts">
  import { provideCommonServiceClient, provideCommonServiceQueryClient } from "$lib/infra/api";
  import { authClient } from "$lib/infra/auth";
  import { beforeNavigate, goto } from "$app/navigation";
  import { onMount } from "svelte";

  let { children } = $props();

  provideCommonServiceClient();
  provideCommonServiceQueryClient();

  // TODO rework
  const session = authClient.useSession();
  const handleNavigation = (...params: any[]) => {
    console.log(params);
    if (!session.value?.data) {
      goto("/login");
    }
  }
  onMount(() => {
    handleNavigation();
  });
  beforeNavigate(handleNavigation);
</script>

<div class="grid h-svh grid-rows-[auto_1fr]">
  <main class="overflow-y-auto">
    {@render children()}
  </main>
</div>
