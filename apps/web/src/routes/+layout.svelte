<script lang="ts">
  import "../app.css";
  import { QueryClientProvider, QueryClient } from "@tanstack/svelte-query";
  import { setApiClient, createApiClient, setSessionStore, createSessionStore } from "$lib/core";
  import { Toaster } from "svelte-sonner";

  let { children } = $props();

  const sessionStore = createSessionStore();
  const queryClient = new QueryClient();

  setSessionStore(sessionStore);
  setApiClient(createApiClient("/api"));
</script>

<QueryClientProvider client={queryClient}>
  {@render children()}
</QueryClientProvider>
<Toaster richColors position="top-right" />
