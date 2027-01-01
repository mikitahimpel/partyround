<script lang="ts">
  import * as m from "$lib/paraglide/messages";
  import SeatStepper from "./seat-stepper.svelte";
  import { ROOM_SEATS } from "./seat-bounds";

  type Props = {
    maxPlayers: number;
    onMaxPlayersChange: (next: number) => void;
  };

  let { maxPlayers, onMaxPlayersChange }: Props = $props();
</script>

<!-- A room is a place: it asks only how many people it holds. Its games are chosen in its
     lobby, and each game says how many it takes. -->
<div class="create-form">
  <section class="create-form__section create-form__section--row">
    <div class="create-form__text">
      <h2 class="create-form__head">{m.room_create_section_seats_title()}</h2>
      <span class="create-form__caption">
        {m.room_create_section_seats_caption_room({ max: ROOM_SEATS.max })}
      </span>
    </div>
    <SeatStepper
      value={maxPlayers}
      min={ROOM_SEATS.min}
      max={ROOM_SEATS.max}
      onChange={onMaxPlayersChange}
    />
  </section>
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
    min-width: 0;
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
