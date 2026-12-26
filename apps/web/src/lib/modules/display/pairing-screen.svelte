<script lang="ts">
  import { BrandLockup } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";
  import { formatClock, secondsLeft } from "./board";
  import { useNow } from "./now.svelte";
  import QrCode from "./qr-code.svelte";

  type Props = { code: string; expiresAt: number; pairUrl: string };
  let { code, expiresAt, pairUrl }: Props = $props();

  const now = useNow();
  const remaining = $derived(formatClock(secondsLeft(expiresAt, now.current)));
</script>

<section class="pairing">
  <header class="pairing__brand"><BrandLockup /></header>
  <div class="pairing__lead">
    <p class="pairing__kicker">{m.display_pairing_kicker()}</p>
    <h1>{m.display_pairing_title()}</h1>
    <p class="pairing__steps">{m.display_pairing_steps()}</p>
    <p class="pairing__code" aria-label={m.display_pairing_code_aria({ code })}>
      {#each code.split("") as char, index (index)}
        <span>{char}</span>
      {/each}
    </p>
    <p class="pairing__expiry">{m.display_pairing_expires({ time: remaining })}</p>
  </div>
  <div class="pairing__qr">
    <QrCode value={pairUrl} label={m.display_pairing_qr_label()} />
  </div>
</section>

<style>
  .pairing {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    gap: var(--space-8) clamp(2rem, 6vw, 8rem);
    padding: clamp(2rem, 5vw, 5rem);
    align-items: center;
  }

  .pairing__brand {
    grid-column: 1 / -1;
  }

  .pairing__lead {
    display: grid;
    gap: var(--space-5);
  }

  .pairing__kicker {
    margin: 0;
    color: var(--color-accent-text);
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  h1 {
    margin: 0;
    font-size: 3.25em;
    font-weight: 650;
    letter-spacing: -0.025em;
    line-height: 1.05;
  }

  .pairing__steps {
    margin: 0;
    max-width: 28em;
    color: var(--color-foreground-muted);
    font-size: 1.2em;
    line-height: 1.5;
  }

  .pairing__code {
    display: flex;
    gap: 0.18em;
    margin: var(--space-4) 0 0;
    font-size: clamp(3rem, 7vw, 7.5rem);
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }

  .pairing__code span {
    display: grid;
    place-items: center;
    width: 1.2em;
    padding-block: 0.12em;
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
  }

  .pairing__expiry {
    margin: 0;
    color: var(--color-foreground-subtle);
    font-variant-numeric: tabular-nums;
  }

  .pairing__qr {
    width: min(100%, 22em);
    justify-self: center;
  }

  @media (max-width: 760px) {
    .pairing {
      grid-template-columns: 1fr;
    }

    .pairing__qr {
      width: min(100%, 14em);
    }
  }
</style>
