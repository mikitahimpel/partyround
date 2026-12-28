<script lang="ts">
  import { renderSVG } from "uqr";

  // Phones scan a TV across a room more reliably with stronger error correction.
  const QR_ERROR_CORRECTION = "Q";
  const QR_BORDER_MODULES = 0;
  // Warm cream and near-black, as on the mockups; the contrast still scans from across a room.
  const QR_LIGHT = "#f6f2ea";
  const QR_DARK = "#151311";
  const PLATE_PADDING = 18;

  type Props = { value: string; size: number; label: string };
  let { value, size, label }: Props = $props();

  const svg = $derived(
    renderSVG(value, {
      ecc: QR_ERROR_CORRECTION,
      border: QR_BORDER_MODULES,
      whiteColor: QR_LIGHT,
      blackColor: QR_DARK,
    }),
  );
</script>

<!-- The SVG is generated locally from our own URL, never from user input. -->
<div
  class="plate"
  role="img"
  aria-label={label}
  style="width: {size}px; height: {size}px; padding: {PLATE_PADDING}px; background: {QR_LIGHT}"
>
  {@html svg}
</div>

<style>
  .plate {
    flex: none;
    box-sizing: border-box;
    border-radius: 24px;
  }

  .plate :global(svg) {
    display: block;
    width: 100%;
    height: 100%;
    shape-rendering: crispEdges;
  }
</style>
