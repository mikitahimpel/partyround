<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import confetti from "canvas-confetti";

  /** One short burst from each side: a celebration, not a screensaver. */
  const BURST_MS = 900;
  const PLAYER_COLOR_TOKENS = [
    "--color-player-1",
    "--color-player-3",
    "--color-player-5",
    "--color-player-7",
  ] as const;
  const HEX_RADIX = 16;
  const HEX_PAIR = 2;

  let canvas: HTMLCanvasElement | undefined = undefined;
  let frameId: number | null = null;
  let fireConfetti: ReturnType<typeof confetti.create> | null = null;

  function toHexChannel(value: number) {
    return value.toString(HEX_RADIX).padStart(HEX_PAIR, "0");
  }

  /** canvas-confetti only parses hex, while the tokens are oklch; a 1px canvas converts. */
  function resolveTokenColors(element: HTMLElement, probe: CanvasRenderingContext2D): string[] {
    const styles = getComputedStyle(element);
    return PLAYER_COLOR_TOKENS.map((token) => {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = styles.getPropertyValue(token).trim();
      probe.fillRect(0, 0, 1, 1);
      const [red, green, blue] = probe.getImageData(0, 0, 1, 1).data;
      return "#" + toHexChannel(red) + toHexChannel(green) + toHexChannel(blue);
    });
  }

  function burst(angle: number, originX: number, colors: string[]) {
    fireConfetti?.({
      particleCount: 2,
      angle,
      spread: 42,
      startVelocity: 28,
      gravity: 0.9,
      ticks: 110,
      scalar: 0.7,
      colors,
      origin: { x: originX, y: 0.15 },
      disableForReducedMotion: true,
    });
  }

  onMount(() => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || !canvas) return;
    // Without 2D canvas support (blocked canvas, jsdom) canvas-confetti throws on reset.
    const probe = document.createElement("canvas").getContext("2d");
    if (!probe) return;

    fireConfetti = confetti.create(canvas, {
      disableForReducedMotion: true,
      resize: true,
      useWorker: true,
    });
    const colors = resolveTokenColors(canvas, probe);
    const end = Date.now() + BURST_MS;

    function frame() {
      burst(58, 0, colors);
      burst(122, 1, colors);
      if (Date.now() < end) frameId = requestAnimationFrame(frame);
    }

    frame();
  });

  onDestroy(() => {
    if (frameId !== null) cancelAnimationFrame(frameId);
    fireConfetti?.reset();
  });
</script>

<canvas bind:this={canvas} class="confetti-canvas" aria-hidden="true"></canvas>

<style>
  .confetti-canvas {
    position: absolute;
    inset: 0;
    z-index: 3;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
</style>
