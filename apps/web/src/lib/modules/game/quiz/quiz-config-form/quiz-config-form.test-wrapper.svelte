<script lang="ts">
  import { setApiClient } from "$lib/core";
  import type { ApiClient } from "$lib/core";
  import QuizConfigForm from "./quiz-config-form.svelte";
  import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";

  export let roomCode = "";
  export let apiClient: ApiClient = undefined as unknown as ApiClient;

  setApiClient(apiClient);

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
</script>

<QueryClientProvider client={queryClient}>
  <QuizConfigForm {roomCode} />
</QueryClientProvider>
