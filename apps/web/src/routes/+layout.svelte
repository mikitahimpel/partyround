<script lang="ts">
  import "../app.css";
  import { QueryClientProvider, QueryClient } from "@tanstack/svelte-query";
  import { setApiClient, createApiClient } from "$lib/core";

  let { children } = $props();

  const queryClient = new QueryClient();
  setApiClient(createApiClient("/api", () => localStorage.getItem("token")));
</script>

<QueryClientProvider client={queryClient}>
  {@render children()}
</QueryClientProvider>
