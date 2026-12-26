<script lang="ts">
  import * as m from "$lib/paraglide/messages";
  import QrCode from "./qr-code.svelte";

  type Props = { roomCode: string; origin: string };
  let { roomCode, origin }: Props = $props();

  const joinUrl = $derived(`${origin}/join/${roomCode}`);
  const host = $derived(origin.replace(/^https?:\/\//, ""));
</script>

<section class="join" aria-label={m.display_join_code_label()}>
  <div class="join__text">
    <p class="join__label">{m.display_join_label()} <span>{host}/join</span></p>
    <p class="join__code">{roomCode}</p>
  </div>
  <div class="join__qr">
    <QrCode value={joinUrl} label={m.display_join_qr_label({ code: roomCode })} />
  </div>
</section>

<style>
  .join {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 6.5em;
    gap: var(--space-4);
    align-items: center;
    padding: var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
  }

  .join__text {
    display: grid;
    gap: var(--space-1);
    min-width: 0;
  }

  .join__label {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: 0.9em;
  }

  .join__label span {
    color: var(--color-foreground);
    font-weight: 600;
  }

  .join__code {
    margin: 0;
    font-size: 2.6em;
    font-weight: 700;
    letter-spacing: 0.06em;
    font-variant-numeric: tabular-nums;
  }
</style>
