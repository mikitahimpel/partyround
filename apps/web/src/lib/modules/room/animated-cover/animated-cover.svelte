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
    class="relative aspect-video overflow-hidden rounded-[0.5rem]"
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
  <div class="relative aspect-video overflow-hidden rounded-[0.5rem] border border-neutral-950/10 bg-[linear-gradient(145deg,#19191d_0%,#101014_62%,#07080a_100%)] animate-breathe" role="img" aria-label={alt}>
    <div class="absolute inset-4 rounded-[0.38rem] border border-white/10 bg-white/[0.03]"></div>
    <div class="absolute inset-0 grid place-items-center">
      <div class="cover-placeholder-mark" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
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

  .cover-placeholder-mark {
    display: grid;
    grid-template-columns: repeat(2, 0.75rem);
    gap: 0.22rem;
    opacity: 0.72;
  }

  .cover-placeholder-mark span {
    width: 0.75rem;
    height: 0.75rem;
    border-radius: 999px;
  }

  .cover-placeholder-mark span:nth-child(1) {
    background: #ff6a3d;
  }

  .cover-placeholder-mark span:nth-child(2) {
    background: #23b7d2;
  }

  .cover-placeholder-mark span:nth-child(3) {
    grid-column: 1 / -1;
    margin-inline: auto;
    background: #f5d75c;
  }
</style>
