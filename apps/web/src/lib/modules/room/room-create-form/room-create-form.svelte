<script lang="ts">
  import { untrack } from "svelte";
  import { createMutation } from "@tanstack/svelte-query";
  import { Minus, Plus, Sparkles, Trophy } from "@lucide/svelte";
  import { Button } from "$lib/ui/components/button";
  import { Input } from "$lib/ui/components/input";
  import { Label } from "$lib/ui/components/label";
  import { getApiClient } from "$lib/core";
  import { createRoom, type CreateRoomParams } from "../room-service";
  import type { QuizTeamMode } from "@partyround/schema";

  type Props = {
    initialName?: string;
    initialMode?: "who-am-i" | "quiz";
  };
  let { initialName = "", initialMode = "who-am-i" }: Props = $props();

  const apiClient = getApiClient();

  let name = $state(untrack(() => initialName));
  let mode = $state<"who-am-i" | "quiz">(untrack(() => initialMode));
  let maxPlayers = $state(8);
  let teamMode = $state<QuizTeamMode>("ffa");
  const seatPreviewCount = $derived(
    Math.min(8, Math.max(0, Math.floor(Number(maxPlayers) || 0))),
  );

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

  function adjustMaxPlayers(delta: number) {
    maxPlayers = Math.min(20, Math.max(2, (Number(maxPlayers) || 2) + delta));
  }
</script>

<form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="room-create-form">
  <div class="space-y-2">
    <Label for="name">Room Name</Label>
    <Input id="name" bind:value={name} placeholder="Friday Game Night" required class="game-input" />
  </div>

  <div class="space-y-2">
    <Label>Game Mode</Label>
    <div class="mode-picker">
      <Button
        variant={mode === "who-am-i" ? "default" : "outline"}
        class="mode-picker__button {mode === 'who-am-i' ? 'mode-picker__button--active' : ''}"
        aria-pressed={mode === "who-am-i"}
        onclick={() => (mode = "who-am-i")}
        type="button"
      >
        <span class="mode-picker__visual">
          <img src="/images/props/mystery-role-token.png" alt="" aria-hidden="true" />
          <Sparkles />
        </span>
        <span class="mode-picker__copy">
          <span class="mode-picker__title">Who Am I</span>
          <span class="mode-picker__description">Guess hidden roles</span>
        </span>
      </Button>
      <Button
        variant={mode === "quiz" ? "default" : "outline"}
        class="mode-picker__button {mode === 'quiz' ? 'mode-picker__button--active' : ''}"
        aria-pressed={mode === "quiz"}
        onclick={() => (mode = "quiz")}
        type="button"
      >
        <span class="mode-picker__visual">
          <img src="/images/props/score-podium.png" alt="" aria-hidden="true" />
          <Trophy />
        </span>
        <span class="mode-picker__copy">
          <span class="mode-picker__title">Quiz</span>
          <span class="mode-picker__description">Answer quick prompts</span>
        </span>
      </Button>
    </div>
  </div>

  <div class="room-seat-control">
    <div class="flex items-center justify-between gap-3">
      <Label for="maxPlayers">Max Players</Label>
      <div class="room-seat-control__stepper" aria-label="Adjust max players">
        <Button type="button" variant="outline" size="icon" onclick={() => adjustMaxPlayers(-1)} disabled={maxPlayers <= 2} aria-label="Decrease max players">
          <Minus />
        </Button>
        <Button type="button" variant="outline" size="icon" onclick={() => adjustMaxPlayers(1)} disabled={maxPlayers >= 20} aria-label="Increase max players">
          <Plus />
        </Button>
      </div>
    </div>
    <div class="room-seat-control__body">
      <Input id="maxPlayers" type="number" bind:value={maxPlayers} min={2} max={20} class="game-input" />
      <div class="room-seat-control__meter" aria-hidden="true">
        {#each Array(seatPreviewCount) as _}
          <span></span>
        {/each}
      </div>
    </div>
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

  <Button type="submit" disabled={mutation.isPending || !name} class="w-full game-submit-button">
    {mutation.isPending ? "Creating..." : "Create Room"}
  </Button>
</form>
