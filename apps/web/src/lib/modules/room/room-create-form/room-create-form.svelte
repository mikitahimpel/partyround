<script lang="ts">
  import { untrack } from "svelte";
  import { createMutation } from "@tanstack/svelte-query";
  import { Minus, Plus, Sparkles, Trophy, Users, User } from "@lucide/svelte";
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
  <div class="field-group">
    <Label for="name">{m.room_create_form_name_label()}</Label>
    <Input id="name" bind:value={name} placeholder={m.room_create_form_name_placeholder()} required class="game-input" />
  </div>

  <div class="field-group">
    <Label>{m.room_create_form_mode_label()}</Label>
    <div class="mode-picker">
      <Button
        variant={mode === "who-am-i" ? "default" : "outline"}
        class="mode-picker__button {mode === 'who-am-i' ? 'mode-picker__button--active' : ''}"
        aria-pressed={mode === "who-am-i"}
        onclick={() => (mode = "who-am-i")}
        type="button"
      >
        <Sparkles class="mode-picker__badge" />
        <span class="mode-picker__art">
          <img src="/images/props/mystery-role-token.png" alt="" aria-hidden="true" />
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
        <Trophy class="mode-picker__badge" />
        <span class="mode-picker__art">
          <img src="/images/props/score-podium.png" alt="" aria-hidden="true" />
        </span>
        <span class="mode-picker__copy">
          <span class="mode-picker__title">{m.room_create_form_mode_quiz_title()}</span>
          <span class="mode-picker__description">{m.room_create_form_mode_quiz_description()}</span>
        </span>
      </Button>
    </div>
  </div>

  <div class="room-seat-control">
    <div class="seat-control__row">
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
    <div class="field-group">
      <Label id="teamMode-label">{m.room_create_form_team_mode_label()}</Label>
      <div
        class="team-mode-toggle"
        role="radiogroup"
        aria-labelledby="teamMode-label"
      >
        <button
          type="button"
          role="radio"
          aria-checked={teamMode === "ffa"}
          class="team-mode-toggle__option {teamMode === 'ffa' ? 'team-mode-toggle__option--active' : ''}"
          onclick={() => (teamMode = "ffa")}
        >
          <User class="team-mode-toggle__icon" />
          <span>{m.room_create_form_team_mode_ffa()}</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={teamMode === "teams"}
          class="team-mode-toggle__option {teamMode === 'teams' ? 'team-mode-toggle__option--active' : ''}"
          onclick={() => (teamMode = "teams")}
        >
          <Users class="team-mode-toggle__icon" />
          <span>{m.room_create_form_team_mode_teams()}</span>
        </button>
      </div>
    </div>
  {/if}

  {#if mutation.isError}
    <p class="form-error">{m.room_create_form_submit_error()}</p>
  {/if}

  <Button type="submit" disabled={mutation.isPending || !name} class="game-submit-button form-submit-full">
    {mutation.isPending ? m.room_create_form_submit_loading() : m.room_create_form_submit()}
  </Button>
</form>

<style>
  .room-create-form {
    display: grid;
    min-width: 0;
    gap: 1.3rem;
  }

  .premium-select {
    display: flex;
    width: 100%;
    height: 2.75rem;
    min-width: 0;
    padding: 0 0.85rem;
    color: #101014;
    font-size: 0.875rem;
    font-weight: 650;
    background: rgba(255, 255, 255, 0.78);
    border: 1px solid rgba(16, 16, 20, 0.12);
    border-radius: 0.5rem;
    outline: none;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72);
  }

  .premium-select:focus-visible {
    border-color: rgba(16, 16, 20, 0.28);
    box-shadow: 0 0 0 3px rgba(16, 16, 20, 0.08);
  }

  :global(.game-input) {
    min-height: 3rem;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(255, 255, 255, 0.72)),
      rgba(255, 255, 255, 0.8);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.82),
      0 10px 24px rgba(16, 16, 20, 0.045);
  }

  :global(.game-submit-button) {
    min-height: 3rem;
    box-shadow:
      0 18px 38px rgba(16, 16, 20, 0.18),
      inset 0 1px 0 rgba(255, 255, 255, 0.13);
  }

  .field-group > :global(* + *) {
    margin-top: var(--space-2);
  }
  .seat-control__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .form-error {
    font-size: var(--text-sm);
    color: #ef4444;
  }
  :global(.form-submit-full) {
    width: 100%;
  }

  .mode-picker {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }

  :global(.btn.mode-picker__button) {
    position: relative;
    display: grid;
    grid-template-columns: auto 1fr;
    grid-template-rows: auto 1fr;
    grid-template-areas:
      "badge art"
      "copy copy";
    width: 100%;
    height: auto;
    min-height: 8.75rem;
    align-items: start;
    justify-items: start;
    gap: 0.5rem 0.75rem;
    overflow: hidden;
    padding: 0.9rem;
    text-align: left;
    white-space: normal;
    border-radius: var(--radius);
    transition:
      border-color 180ms ease,
      box-shadow 180ms ease,
      transform 180ms ease,
      background-color 180ms ease;
  }

  :global(.mode-picker__button::before) {
    position: absolute;
    inset: 0 0 auto;
    height: 3px;
    pointer-events: none;
    content: "";
    background: rgba(16, 16, 20, 0.12);
  }

  :global(.mode-picker__button--active::before) {
    background: #23b7d2;
  }

  :global(.mode-picker__button:hover) {
    transform: translateY(-1px);
  }

  :global(.mode-picker__button:active) {
    transform: translateY(0);
  }

  :global(.mode-picker__badge) {
    grid-area: badge;
    width: 1.25rem;
    height: 1.25rem;
    color: currentColor;
  }

  .mode-picker__art {
    grid-area: art;
    position: relative;
    display: block;
    justify-self: end;
    width: 3.75rem;
    height: 3.75rem;
    pointer-events: none;
  }

  .mode-picker__art img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    opacity: 0.95;
    filter: drop-shadow(0 10px 16px rgba(16, 16, 20, 0.18));
    transform: rotate(6deg);
  }

  .mode-picker__copy {
    grid-area: copy;
    display: grid;
    gap: 0.25rem;
    align-self: end;
  }

  .mode-picker__title {
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: 1.25rem;
    font-weight: 660;
    line-height: 1.05;
  }

  .mode-picker__description {
    color: currentColor;
    font-size: 0.75rem;
    font-weight: 650;
    line-height: 1.35;
    opacity: 0.62;
  }

  .room-seat-control {
    display: grid;
    gap: 0.65rem;
  }

  .room-seat-control__stepper {
    display: flex;
    gap: 0.42rem;
  }

  .room-seat-control__stepper :global([data-slot="button"]) {
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 0.5rem;
  }

  .room-seat-control__body {
    display: grid;
    grid-template-columns: minmax(5.5rem, 0.45fr) minmax(0, 1fr);
    gap: 0.7rem;
    align-items: center;
  }

  .room-seat-control__meter {
    display: flex;
    min-height: 3rem;
    align-items: center;
    gap: 0.32rem;
    overflow: hidden;
    padding: 0.5rem 0.62rem;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.78), rgba(255, 255, 255, 0.54)),
      rgba(255, 255, 255, 0.66);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
  }

  .room-seat-control__meter span {
    width: 1.15rem;
    height: 1.15rem;
    flex: 0 0 auto;
    background: #23b7d2;
    border: 2px solid rgba(255, 255, 255, 0.8);
    border-radius: 999px;
    box-shadow: 0 8px 16px rgba(16, 16, 20, 0.08);
  }

  .room-seat-control__meter span:nth-child(2n) {
    background: #f5d75c;
  }

  .room-seat-control__meter span:nth-child(3n) {
    background: #ff6a3d;
  }

  .team-mode-toggle {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.35rem;
    padding: 0.32rem;
    background: rgba(255, 255, 255, 0.66);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: 0.65rem;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72);
  }

  .team-mode-toggle__option {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    min-height: 2.4rem;
    padding: 0.45rem 0.75rem;
    color: rgba(16, 16, 20, 0.6);
    font-family: inherit;
    font-size: 0.875rem;
    font-weight: 650;
    text-align: center;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 0.5rem;
    cursor: pointer;
    transition:
      background-color 160ms ease,
      color 160ms ease,
      border-color 160ms ease,
      box-shadow 160ms ease;
  }

  .team-mode-toggle__option:hover {
    color: rgba(16, 16, 20, 0.85);
  }

  .team-mode-toggle__option:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px rgba(16, 16, 20, 0.12);
  }

  .team-mode-toggle__option--active {
    color: #101014;
    background: rgba(255, 255, 255, 0.96);
    border-color: rgba(16, 16, 20, 0.12);
    box-shadow:
      0 6px 14px rgba(16, 16, 20, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.9);
  }

  .team-mode-toggle :global(.team-mode-toggle__icon) {
    width: 1rem;
    height: 1rem;
  }

  @media (max-width: 640px) {
    .mode-picker {
      grid-template-columns: 1fr;
    }

    :global(.btn.mode-picker__button) {
      min-height: 7.4rem;
    }

    .room-seat-control__body {
      grid-template-columns: 1fr;
    }
  }
</style>
