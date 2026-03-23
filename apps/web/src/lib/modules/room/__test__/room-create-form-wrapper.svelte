<script lang="ts">
  import { setApiClient } from "$lib/core";
  import type { ApiClient } from "$lib/core";
  import RoomCreateForm from "../room-create-form.svelte";
  import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";

  type Props = {
    apiClient: ApiClient;
  };
  const props: Props = $props();

  setApiClient(props.apiClient);

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
</script>

<QueryClientProvider client={queryClient}>
  <RoomCreateForm />
</QueryClientProvider>
