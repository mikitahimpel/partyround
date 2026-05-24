<script lang="ts">
  import { setApiClient } from "$lib/core";
  import type { ApiClient } from "$lib/core";
  import RoomCreateForm from "./room-create-form.svelte";
  import type { QuizTeamMode } from "@partyround/schema";
  import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";

  export let apiClient: ApiClient = undefined as unknown as ApiClient;

  setApiClient(apiClient);

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  let mode: "who-am-i" | "quiz" = "who-am-i";
  let maxPlayers = 8;
  let teamMode: QuizTeamMode = "ffa";
</script>

<QueryClientProvider client={queryClient}>
  <RoomCreateForm
    {mode}
    {maxPlayers}
    {teamMode}
    onModeChange={(next) => (mode = next)}
    onMaxPlayersChange={(next) => (maxPlayers = next)}
    onTeamModeChange={(next) => (teamMode = next)}
  />
</QueryClientProvider>
