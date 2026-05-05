<script lang="ts">
  import { createMutation } from "@tanstack/svelte-query";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getApiClient } from "$lib/core";
  import { createRoom, type CreateRoomParams } from "../room-service";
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
    mutation.mutate({
      name,
      mode,
      settings: mode === "quiz"
        ? { maxPlayers, teamMode }
        : { maxPlayers },
    });
  }
</script>

<form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="room-create-form">
  <div class="space-y-2">
    <Label for="name">Room Name</Label>
    <Input id="name" bind:value={name} placeholder="Friday Game Night" required />
  </div>

  <div class="space-y-2">
    <Label>Game Mode</Label>
    <div class="mode-picker">
      <Button
        variant={mode === "who-am-i" ? "default" : "outline"}
        class="mode-picker__button h-auto flex-col items-start gap-1 px-4 py-3 text-left"
        aria-pressed={mode === "who-am-i"}
        onclick={() => (mode = "who-am-i")}
        type="button"
      >
        <span>Who Am I</span>
        <span class="mode-picker__description">Guess hidden roles</span>
      </Button>
      <Button
        variant={mode === "quiz" ? "default" : "outline"}
        class="mode-picker__button h-auto flex-col items-start gap-1 px-4 py-3 text-left"
        aria-pressed={mode === "quiz"}
        onclick={() => (mode = "quiz")}
        type="button"
      >
        <span>Quiz</span>
        <span class="mode-picker__description">Answer quick prompts</span>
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
        class="premium-select"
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
