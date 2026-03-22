<script lang="ts">
  import { createMutation } from "@tanstack/svelte-query";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getApiClient } from "$lib/core";
  import { createRoom, type CreateRoomParams } from "./room-service";

  const apiClient = getApiClient();

  let name = $state("");
  let mode = $state<"who-am-i" | "quiz">("who-am-i");
  let maxPlayers = $state(8);

  const mutation = createMutation(() => ({
    mutationFn: (params: CreateRoomParams) => createRoom(apiClient, params),
  }));

  function handleSubmit() {
    mutation.mutate({ name, mode, settings: { maxPlayers } });
  }
</script>

<form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="space-y-6 max-w-md">
  <div class="space-y-2">
    <Label for="name">Room Name</Label>
    <Input id="name" bind:value={name} placeholder="Friday Game Night" required />
  </div>

  <div class="space-y-2">
    <Label>Game Mode</Label>
    <div class="flex gap-3">
      <Button
        variant={mode === "who-am-i" ? "default" : "outline"}
        onclick={() => (mode = "who-am-i")}
        type="button"
      >
        Who Am I
      </Button>
      <Button
        variant={mode === "quiz" ? "default" : "outline"}
        onclick={() => (mode = "quiz")}
        type="button"
      >
        Quiz
      </Button>
    </div>
  </div>

  <div class="space-y-2">
    <Label for="maxPlayers">Max Players</Label>
    <Input id="maxPlayers" type="number" bind:value={maxPlayers} min={2} max={20} />
  </div>

  {#if mutation.isError}
    <p class="text-sm text-red-500">Failed to create room. Please try again.</p>
  {/if}

  <Button type="submit" disabled={mutation.isPending || !name} class="w-full">
    {mutation.isPending ? "Creating..." : "Create Room"}
  </Button>
</form>
