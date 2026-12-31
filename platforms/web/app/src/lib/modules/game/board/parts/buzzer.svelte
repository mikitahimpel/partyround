<script lang="ts">
  import type { Buzzer } from "@partyround/game-board";
  import { Clock } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";

  type Props = { buzzer: Buzzer; disabled: boolean; onBuzz: () => void };

  let { buzzer, disabled, onBuzz }: Props = $props();

  const clock = new Clock();

  const lockedUntil = $derived(
    buzzer._tag === "Early" || buzzer._tag === "Ready" ? buzzer.lockedUntil : null,
  );
  const isLocked = $derived(lockedUntil !== null && lockedUntil > clock.now);

  // Pressing while the host still reads is allowed: the game locks that player out for a moment.
  const pressable = $derived(buzzer._tag === "Early" || buzzer._tag === "Ready");

  const label = $derived.by(() => {
    if (isLocked) return m.game_board_buzz_locked();
    if (buzzer._tag === "Early") return m.game_board_buzz_wait();
    if (buzzer._tag === "Spent") return m.game_board_buzz_spent();
    if (buzzer._tag === "Answering") return m.game_board_buzz_you();
    return m.game_board_buzz();
  });
</script>

<!-- A buzzer the player can no longer press says where they stand: a status, not a dead button. -->
{#if pressable}
  <button
    type="button"
    class={["buzzer", `is-${buzzer._tag.toLowerCase()}`, isLocked && "is-locked"]}
    disabled={disabled || isLocked}
    onclick={onBuzz}
  >
    {label}
  </button>
{:else if buzzer._tag !== "Off"}
  <p class={["buzzer", `is-${buzzer._tag.toLowerCase()}`]} role="status">{label}</p>
{/if}

<style>
  /* The phone is a buzzer: one large target under the thumb. */
  .buzzer {
    display: grid;
    place-items: center;
    width: 100%;
    margin: 0;
    min-height: 9rem;
    padding: var(--space-4);
    color: var(--color-accent-foreground);
    font: inherit;
    font-size: var(--text-title-2);
    font-weight: var(--font-weight-bold);
    background: var(--color-accent);
    border: 0;
    border-radius: var(--card-radius);
    cursor: pointer;
    transition:
      transform var(--duration-fast) var(--ease-out),
      background var(--duration-fast) var(--ease-standard);
  }

  .buzzer:enabled:active {
    transform: scale(0.97);
  }

  .buzzer.is-early,
  .buzzer.is-spent,
  .buzzer.is-locked {
    color: var(--color-foreground-muted);
    background: var(--color-fill);
  }

  .buzzer.is-answering {
    color: var(--color-accent-foreground);
    background: var(--color-success);
  }

  .buzzer:disabled {
    cursor: default;
  }

  /* Where the player stands, once the buzzer can't be pressed, is a line of text with a dot in
     the state's colour: nothing about it looks like the button it replaced. */
  p.buzzer {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: var(--space-2);
    min-height: 0;
    padding: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
    background: none;
    border-radius: 0;
    cursor: default;
  }

  p.buzzer::before {
    flex: none;
    width: var(--space-2);
    height: var(--space-2);
    border-radius: var(--pill-radius);
    background: var(--color-foreground-subtle);
    content: "";
  }

  p.buzzer.is-answering,
  p.buzzer.is-early,
  p.buzzer.is-spent {
    background: none;
  }

  p.buzzer.is-answering {
    color: var(--color-foreground);
  }

  p.buzzer.is-answering::before {
    background: var(--color-success);
  }

  @media (prefers-reduced-motion: reduce) {
    .buzzer {
      transition: none;
    }
  }
</style>
