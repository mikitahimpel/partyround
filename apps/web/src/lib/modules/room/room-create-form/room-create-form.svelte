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
  import * as m from "$lib/paraglide/messages";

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
    <Label for="name">{m.room_create_form_name_label()}</Label>
    <Input id="name" bind:value={name} placeholder={m.room_create_form_name_placeholder()} required class="game-input" />
  </div>

  <div class="space-y-2">
    <Label>{m.room_create_form_mode_label()}</Label>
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
          <span class="mode-picker__title">{m.room_create_form_mode_whoami_title()}</span>
          <span class="mode-picker__description">{m.room_create_form_mode_whoami_description()}</span>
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
          <span class="mode-picker__title">{m.room_create_form_mode_quiz_title()}</span>
          <span class="mode-picker__description">{m.room_create_form_mode_quiz_description()}</span>
        </span>
      </Button>
    </div>
  </div>

  <div class="room-seat-control">
    <div class="flex items-center justify-between gap-3">
      <Label for="maxPlayers">{m.room_create_form_max_players_label()}</Label>
      <div class="room-seat-control__stepper" aria-label={m.room_create_form_max_players_stepper_aria()}>
        <Button type="button" variant="outline" size="icon" onclick={() => adjustMaxPlayers(-1)} disabled={maxPlayers <= 2} aria-label={m.room_create_form_max_players_decrease_aria()}>
          <Minus />
        </Button>
        <Button type="button" variant="outline" size="icon" onclick={() => adjustMaxPlayers(1)} disabled={maxPlayers >= 20} aria-label={m.room_create_form_max_players_increase_aria()}>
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
      <Label for="teamMode">{m.room_create_form_team_mode_label()}</Label>
      <select
        id="teamMode"
        bind:value={teamMode}
        class="premium-select"
      >
        <option value="ffa">{m.room_create_form_team_mode_ffa()}</option>
        <option value="teams">{m.room_create_form_team_mode_teams()}</option>
      </select>
    </div>
  {/if}

  {#if mutation.isError}
    <p class="text-sm text-red-500">{m.room_create_form_submit_error()}</p>
  {/if}

  <Button type="submit" disabled={mutation.isPending || !name} class="w-full game-submit-button">
    {mutation.isPending ? m.room_create_form_submit_loading() : m.room_create_form_submit()}
  </Button>
</form>
