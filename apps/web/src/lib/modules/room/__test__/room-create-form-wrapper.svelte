<script lang="ts">
  import { setApiClient } from "$lib/core";
  import type { ApiClient } from "$lib/core";
  import RoomCreateForm from "../room-create-form.svelte";
  import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";

  interface Props {
    apiClient: ApiClient;
  }

  let { apiClient }: Props = $props();

  setApiClient(apiClient);

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
</script>

<QueryClientProvider client={queryClient}>
  <RoomCreateForm />
</QueryClientProvider>
