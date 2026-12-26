<script lang="ts">
  import { renderSVG } from "uqr";

  type Props = { value: string; label: string };
  let { value, label }: Props = $props();

  // Phones scan a screen across a room more reliably with stronger error correction.
  const QR_ERROR_CORRECTION = "Q";
  const QR_BORDER_MODULES = 0;

  const svg = $derived(
    renderSVG(value, {
      ecc: QR_ERROR_CORRECTION,
      border: QR_BORDER_MODULES,
      whiteColor: "#ffffff",
      blackColor: "#000000",
    }),
  );
</script>

<!-- The SVG is generated locally from our own URL, never from user input. -->
<div class="qr" role="img" aria-label={label}>{@html svg}</div>

<style>
  .qr {
    display: grid;
    padding: var(--space-3);
    background: #ffffff;
    border-radius: var(--radius-lg);
    aspect-ratio: 1;
  }

  .qr :global(svg) {
    width: 100%;
    height: 100%;
  }
</style>
