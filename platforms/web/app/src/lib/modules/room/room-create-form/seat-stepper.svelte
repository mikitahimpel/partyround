<script lang="ts">
  import { Minus, Plus } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    value: number;
    min: number;
    max: number;
    onChange: (next: number) => void;
  };

  let { value, min, max, onChange }: Props = $props();

  function clamp(next: number) {
    return Math.min(max, Math.max(min, next || min));
  }

  function step(delta: number) {
    onChange(clamp(Number(value) + delta));
  }

  function handleInput(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    onChange(clamp(Number(input.value)));
  }
</script>

<div class="seat-stepper" role="group" aria-label={m.room_create_form_max_players_stepper_aria()}>
  <Button
    type="button"
    variant="outline"
    size="icon"
    onclick={() => step(-1)}
    disabled={value <= min}
    aria-label={m.room_create_form_max_players_decrease_aria()}
  >
    <Minus />
  </Button>
  <input
    id="maxPlayers"
    class="seat-stepper__input"
    type="number"
    inputmode="numeric"
    {min}
    {max}
    {value}
    onchange={handleInput}
    aria-label={m.room_create_form_max_players_label()}
  />
  <Button
    type="button"
    variant="outline"
    size="icon"
    onclick={() => step(1)}
    disabled={value >= max}
    aria-label={m.room_create_form_max_players_increase_aria()}
  >
    <Plus />
  </Button>
</div>

<style>
  .seat-stepper {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
  }

  .seat-stepper__input {
    width: var(--space-12);
    height: var(--control-height-md);
    padding: 0;
    color: var(--color-foreground);
    text-align: center;
    background: transparent;
    border: 0;
    border-radius: var(--control-radius);
    font: inherit;
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
    appearance: textfield;
  }

  .seat-stepper__input::-webkit-inner-spin-button,
  .seat-stepper__input::-webkit-outer-spin-button {
    margin: 0;
    appearance: none;
  }

  /* The count sits between the two buttons, so its ring hugs the field. */
  .seat-stepper__input {
    --focus-ring-offset: 0px;
  }
</style>
