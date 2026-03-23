<script lang="ts">
  import { setApiClient } from "$lib/core";
  import type { ApiClient } from "$lib/core";
  import QuizConfigForm from "../quiz-config-form.svelte";
  import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";

  type Props = {
    roomCode: string;
    apiClient: ApiClient;
  };
  const props: Props = $props();

  setApiClient(props.apiClient);

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
</script>

<QueryClientProvider client={queryClient}>
  <QuizConfigForm roomCode={props.roomCode} />
</QueryClientProvider>
