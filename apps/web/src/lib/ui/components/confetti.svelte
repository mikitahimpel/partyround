<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import confetti from "canvas-confetti";

  let canvas: HTMLCanvasElement | undefined = undefined;
  let frameId: number | null = null;
  let fireConfetti: ReturnType<typeof confetti.create> | null = null;

  onMount(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (!canvas) return;

    fireConfetti = confetti.create(canvas, {
      disableForReducedMotion: true,
      resize: true,
      useWorker: true,
    });

    const duration = 1300;
    const end = Date.now() + duration;
    const colors = ["#ff9a4b", "#f5d75c", "#54e0d4", "#ffffff"];

    function frame() {
      fireConfetti?.({
        particleCount: 2,
        angle: 58,
        spread: 42,
        startVelocity: 30,
        gravity: 0.9,
        ticks: 120,
        scalar: 0.72,
        colors,
        origin: { x: 0, y: 0.2 },
        disableForReducedMotion: true,
      });
      fireConfetti?.({
        particleCount: 2,
        angle: 122,
        spread: 42,
        startVelocity: 30,
        gravity: 0.9,
        ticks: 120,
        scalar: 0.72,
        colors,
        origin: { x: 1, y: 0.2 },
        disableForReducedMotion: true,
      });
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
    z-index: 1;
    width: 100%;
    height: 100%;
    opacity: 0.82;
    pointer-events: none;
  }
</style>
