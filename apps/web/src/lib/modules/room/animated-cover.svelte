<script lang="ts">
  type Props = {
    url: string | null;
    alt?: string;
  };
  let { url, alt = "Room cover" }: Props = $props();
  let mouseX = $state(0.5);
  let mouseY = $state(0.5);

  function handleMouseMove(e: MouseEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    mouseX = (e.clientX - rect.left) / rect.width;
    mouseY = (e.clientY - rect.top) / rect.height;
  }

  function handleMouseLeave() {
    mouseX = 0.5;
    mouseY = 0.5;
  }

  const transform = $derived(
    `scale(1.05) translate(${(mouseX - 0.5) * -10}px, ${(mouseY - 0.5) * -10}px)`,
  );
</script>

{#if url}
  <div
    class="relative overflow-hidden rounded-xl aspect-video"
    onmousemove={handleMouseMove}
    onmouseleave={handleMouseLeave}
    role="img"
    aria-label={alt}
  >
    <img
      src={url}
      {alt}
      class="w-full h-full object-cover transition-transform duration-300 ease-out animate-breathe"
      style="transform: {transform}"
    />
    <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent animate-gradient"></div>
  </div>
{:else}
  <div class="relative overflow-hidden rounded-xl aspect-video bg-gradient-to-br from-purple-900/40 to-blue-900/40 animate-breathe">
    <div class="absolute inset-0 flex items-center justify-center">
      <span class="text-4xl text-white/20">🎮</span>
    </div>
  </div>
{/if}

<style>
  @keyframes breathe {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.02); }
  }

  @keyframes gradient-shift {
    0%, 100% { opacity: 0.6; }
    50% { opacity: 0.3; }
  }

  .animate-breathe {
    animation: breathe 4s ease-in-out infinite;
  }

  .animate-gradient {
    animation: gradient-shift 3s ease-in-out infinite;
  }
</style>
