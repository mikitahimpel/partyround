<script lang="ts">
  import { slide } from "svelte/transition";
  import { Minus, Plus, Users, User } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import type { GameModeId, QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import { clampSeats, seatBoundsFor } from "./seat-bounds";

  type Props = {
    mode: GameModeId;
    maxPlayers: number;
    teamMode: QuizTeamMode;
    onModeChange: (next: GameModeId) => void;
    onMaxPlayersChange: (next: number) => void;
    onTeamModeChange: (next: QuizTeamMode) => void;
  };

  let {
    mode,
    maxPlayers,
    teamMode,
    onModeChange,
    onMaxPlayersChange,
    onTeamModeChange,
  }: Props = $props();

  const bounds = $derived(seatBoundsFor(mode));

  function adjustMaxPlayers(delta: number) {
    onMaxPlayersChange(clampSeats(mode, (Number(maxPlayers) || bounds.min) + delta));
  }

  function chooseMode(next: GameModeId) {
    onModeChange(next);
    onMaxPlayersChange(clampSeats(next, maxPlayers));
  }

  const paddedSeats = $derived(String(maxPlayers).padStart(2, "0"));
</script>

<div class="create-form">
  <section class="create-form__section">
    <header class="create-section-head">
      <h2 class="create-section-head__title">{m.room_create_section_mode_title()}</h2>
      <span class="create-section-head__pill">{m.room_create_section_mode_caption()}</span>
    </header>
    <div class="mode-picker">
      <Button
        variant={mode === "who-am-i" ? "default" : "outline"}
        class="mode-picker__button"
        aria-pressed={mode === "who-am-i"}
        onclick={() => chooseMode("who-am-i")}
        type="button"
      >
        <span class="mode-picker__copy">
          <span class="mode-picker__title">{m.room_create_form_mode_whoami_title()}</span>
          <span class="mode-picker__description">{m.room_create_form_mode_whoami_description()}</span>
        </span>
      </Button>
      <Button
        variant={mode === "quiz" ? "default" : "outline"}
        class="mode-picker__button"
        aria-pressed={mode === "quiz"}
        onclick={() => chooseMode("quiz")}
        type="button"
      >
        <span class="mode-picker__copy">
          <span class="mode-picker__title">{m.room_create_form_mode_quiz_title()}</span>
          <span class="mode-picker__description">{m.room_create_form_mode_quiz_description()}</span>
        </span>
      </Button>
      <Button
        variant={mode === "signal" ? "default" : "outline"}
        class="mode-picker__button"
        aria-pressed={mode === "signal"}
        onclick={() => chooseMode("signal")}
        type="button"
      >
        <span class="mode-picker__copy">
          <span class="mode-picker__title">{m.room_create_form_mode_signal_title()}</span>
          <span class="mode-picker__description">{m.room_create_form_mode_signal_description()}</span>
        </span>
      </Button>
    </div>
  </section>

  <section class="create-form__section">
    <header class="create-section-head">
      <h2 class="create-section-head__title">{m.room_create_section_seats_title()}</h2>
      <span class="create-section-head__pill">{m.room_create_section_seats_caption({
          min: String(bounds.min).padStart(2, "0"),
          max: String(bounds.max).padStart(2, "0"),
        })}</span>
    </header>
    <div class="seat-stepper" aria-label={m.room_create_form_max_players_stepper_aria()}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        class="seat-stepper__btn"
        onclick={() => adjustMaxPlayers(-1)}
        disabled={maxPlayers <= bounds.min}
        aria-label={m.room_create_form_max_players_decrease_aria()}
      >
        <Minus />
      </Button>
      <div class="seat-stepper__value" aria-live="polite">
        <span class="visually-hidden">{m.room_create_form_max_players_label()}: </span>
        <input
          id="maxPlayers"
          type="number"
          min={bounds.min}
          max={bounds.max}
          value={maxPlayers}
          onchange={(e) => {
            const typed = Number((e.target as HTMLInputElement).value) || bounds.min;
            onMaxPlayersChange(clampSeats(mode, typed));
          }}
          aria-label={m.room_create_form_max_players_label()}
          class="seat-stepper__input"
        />
        <span class="seat-stepper__display" aria-hidden="true">{paddedSeats}</span>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        class="seat-stepper__btn"
        onclick={() => adjustMaxPlayers(1)}
        disabled={maxPlayers >= bounds.max}
        aria-label={m.room_create_form_max_players_increase_aria()}
      >
        <Plus />
      </Button>
    </div>
  </section>

  {#if mode === "quiz"}
    <section class="create-form__section" transition:slide={{ duration: 220 }}>
      <header class="create-section-head">
        <h2 class="create-section-head__title" id="teamMode-label">{m.room_create_section_teams_title()}</h2>
        <span class="create-section-head__pill">{m.room_create_section_teams_caption()}</span>
      </header>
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
          onclick={() => onTeamModeChange("ffa")}
        >
          <User class="team-mode-toggle__icon" />
          <span>{m.room_create_form_team_mode_ffa()}</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={teamMode === "teams"}
          class="team-mode-toggle__option {teamMode === 'teams' ? 'team-mode-toggle__option--active' : ''}"
          onclick={() => onTeamModeChange("teams")}
        >
          <Users class="team-mode-toggle__icon" />
          <span>{m.room_create_form_team_mode_teams()}</span>
        </button>
      </div>
    </section>
  {/if}
</div>

<style>
  .create-form {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .create-form__section {
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
  }

  .create-section-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
  }

  .create-section-head__title {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.6rem, 3vw, 2rem);
    font-weight: 650;
    line-height: 1;
    letter-spacing: 0;
  }

  .create-section-head__pill {
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    padding: 0.36rem 0.7rem;
    color: rgba(16, 16, 20, 0.62);
    font-size: 0.74rem;
    font-weight: 740;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    background: rgba(16, 16, 20, 0.05);
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: 999px;
  }

  /* Mode picker */
  .mode-picker {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }

  @media (min-width: 640px) {
    .mode-picker {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  :global([data-slot="button"].mode-picker__button) {
    width: 100%;
    height: auto;
    min-height: 5.5rem;
    display: flex;
    align-items: flex-start;
    justify-content: flex-start;
    padding: 1rem 1.1rem;
    text-align: left;
    white-space: normal;
    border-radius: var(--radius);
    transition:
      border-color 180ms ease,
      box-shadow 180ms ease,
      background-color 180ms ease;
  }

  .mode-picker__copy {
    display: grid;
    gap: 0.3rem;
    width: 100%;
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

  /* Seat stepper — bare hero-weight numeral flanked by hairline circular buttons */
  .seat-stepper {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    padding: 1rem 0.5rem;
  }

  .seat-stepper :global(.seat-stepper__btn) {
    width: 3rem;
    height: 3rem;
    flex-shrink: 0;
    background: transparent;
    border: 1px solid rgba(16, 16, 20, 0.18);
    border-radius: 50%;
    box-shadow: none;
    transition:
      background-color 160ms ease,
      border-color 160ms ease,
      color 160ms ease;
  }

  .seat-stepper :global(.seat-stepper__btn:hover:not(:disabled)) {
    background: rgba(16, 16, 20, 0.05);
    border-color: rgba(16, 16, 20, 0.32);
  }

  .seat-stepper__value {
    position: relative;
    min-width: 5.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .seat-stepper__display {
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.6rem, 5.4vw, 3.6rem);
    font-weight: 600;
    line-height: 0.96;
    letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
  }

  .seat-stepper__input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    border: 0;
    background: transparent;
    text-align: center;
    font-family: inherit;
    font-size: inherit;
    pointer-events: auto;
  }

  .seat-stepper__input:focus-visible {
    opacity: 1;
    outline: none;
    color: #101014;
    background: #fff;
    box-shadow: 0 0 0 2px rgba(16, 16, 20, 0.18);
    border-radius: 0.5rem;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  /* Team mode toggle */
  .team-mode-toggle {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.35rem;
    padding: 0.32rem;
    background: rgba(255, 255, 255, 0.66);
    border: 1px solid rgba(16, 16, 20, 0.1);
    border-radius: var(--radius);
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
    border-radius: calc(var(--radius) - 0.32rem);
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
    .create-form {
      gap: 0.85rem;
    }

    .create-form__section {
      gap: 0.55rem;
    }

    .create-section-head {
      align-items: center;
      gap: 0.55rem;
    }

    .create-section-head__title {
      font-size: clamp(1.35rem, 5.5vw, 1.7rem);
    }

    .mode-picker {
      grid-template-columns: 1fr;
      gap: 0.45rem;
    }

    :global([data-slot="button"].mode-picker__button) {
      min-height: 3.6rem;
      padding-block: 0.55rem;
    }

    .seat-stepper {
      gap: 1.1rem;
      padding: 0.35rem 0.5rem;
    }

    .seat-stepper :global(.seat-stepper__btn) {
      width: 2.5rem;
      height: 2.5rem;
    }

    .seat-stepper__value {
      min-width: 4rem;
    }

    .seat-stepper__display {
      font-size: clamp(1.95rem, 8vw, 2.4rem);
    }
  }
</style>
