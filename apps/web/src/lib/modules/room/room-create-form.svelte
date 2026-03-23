<script lang="ts">
  import { createMutation } from "@tanstack/svelte-query";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getApiClient } from "$lib/core";
  import { createRoom, type CreateRoomParams } from "./room-service";
  import type { QuizTeamMode } from "@party-games/schema";

  const apiClient = getApiClient();

  let name = $state("");
  let mode = $state<"who-am-i" | "quiz">("who-am-i");
  let maxPlayers = $state(8);
  let teamMode = $state<QuizTeamMode>("ffa");

  const mutation = createMutation(() => ({
    mutationFn: (params: CreateRoomParams) => createRoom(apiClient, params),
  }));

  function handleSubmit() {
    const settings: CreateRoomParams["settings"] = { maxPlayers };
    if (mode === "quiz") {
      settings.teamMode = teamMode;
    }
    mutation.mutate({ name, mode, settings });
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

  {#if mode === "quiz"}
    <div class="space-y-2">
      <Label for="teamMode">Team Mode</Label>
      <select
        id="teamMode"
        bind:value={teamMode}
        class="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <option value="ffa">Free For All</option>
        <option value="teams">Teams</option>
      </select>
    </div>
  {/if}

  {#if mutation.isError}
    <p class="text-sm text-red-500">Failed to create room. Please try again.</p>
  {/if}

  <Button type="submit" disabled={mutation.isPending || !name} class="w-full">
    {mutation.isPending ? "Creating..." : "Create Room"}
  </Button>
</form>
