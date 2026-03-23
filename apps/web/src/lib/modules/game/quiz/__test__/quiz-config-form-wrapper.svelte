<script lang="ts">
  import { setApiClient } from "$lib/core";
  import type { ApiClient } from "$lib/core";
  import QuizConfigForm from "../quiz-config-form.svelte";
  import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";

  interface Props {
    roomCode: string;
    apiClient: ApiClient;
  }

  let { roomCode, apiClient }: Props = $props();

  setApiClient(apiClient);

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
</script>

<QueryClientProvider client={queryClient}>
  <QuizConfigForm {roomCode} />
</QueryClientProvider>
