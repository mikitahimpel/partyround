<script lang="ts">
  import { slide } from "svelte/transition";
  import { SegmentedControl, type SegmentedOption } from "@partyround/ui/segmented-control";
  import type { GameModeId, QuizTeamMode } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import ModeTiles from "./mode-tiles.svelte";
  import SeatStepper from "./seat-stepper.svelte";
  import { clampSeats, hostPresents, playersIn, seatBoundsFor, seatsFor } from "./seat-bounds";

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

  const SECTION_REVEAL_MS = 200;

  const bounds = $derived(seatBoundsFor(mode));
  const caption = $derived(
    hostPresents(mode)
      ? m.room_create_section_seats_caption_host({ min: bounds.min, max: bounds.max })
      : m.room_create_section_seats_caption({ min: bounds.min, max: bounds.max }),
  );

  const TEAM_OPTIONS: ReadonlyArray<SegmentedOption> = [
    { value: "ffa", label: m.room_create_form_team_mode_ffa() },
    { value: "teams", label: m.room_create_form_team_mode_teams() },
  ];

  function chooseMode(next: GameModeId) {
    onModeChange(next);
    onMaxPlayersChange(clampSeats(next, maxPlayers));
  }

  function handleTeamMode(next: string) {
    if (next === "ffa" || next === "teams") onTeamModeChange(next);
  }
</script>

<div class="create-form">
  <section class="create-form__section">
    <h2 class="create-form__head" id="create-mode-title">{m.room_create_section_mode_title()}</h2>
    <ModeTiles {mode} labelledBy="create-mode-title" onModeChange={chooseMode} />
  </section>

  <section class="create-form__section create-form__section--row">
    <div class="create-form__text">
      <h2 class="create-form__head">{m.room_create_section_seats_title()}</h2>
      <span class="create-form__caption">{caption}</span>
    </div>
    <!-- The stepper counts players; the room's seats add the host's when the host presents. -->
    <SeatStepper
      value={playersIn(mode, maxPlayers)}
      min={bounds.min}
      max={bounds.max}
      onChange={(players) => onMaxPlayersChange(seatsFor(mode, players))}
    />
  </section>

  {#if mode === "quiz"}
    <section
      class="create-form__section"
      transition:slide={{ duration: SECTION_REVEAL_MS }}
    >
      <div class="create-form__text">
        <h2 class="create-form__head">{m.room_create_section_teams_title()}</h2>
        <span class="create-form__caption">{m.room_create_section_teams_caption()}</span>
      </div>
      <SegmentedControl
        options={TEAM_OPTIONS}
        value={teamMode}
        width="fill"
        label={m.room_create_section_teams_title()}
        onValueChange={handleTeamMode}
      />
    </section>
  {/if}
</div>

<style>
  .create-form {
    display: grid;
    gap: var(--form-gap);
  }

  .create-form__section {
    display: grid;
    gap: var(--field-gap);
  }

  .create-form__section--row {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    justify-content: space-between;
  }

  .create-form__text {
    display: grid;
  }

  .create-form__head {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }

  .create-form__caption {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }
</style>
