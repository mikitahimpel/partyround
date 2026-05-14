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
    class="animated-cover"
    onmousemove={handleMouseMove}
    onmouseleave={handleMouseLeave}
    role="img"
    aria-label={alt}
  >
    <img
      src={url}
      {alt}
      class="animated-cover__image animate-breathe"
      style="transform: {transform}"
    />
    <div class="animated-cover__overlay animate-gradient"></div>
  </div>
{:else}
  <div class="animated-cover animated-cover--placeholder animate-breathe" role="img" aria-label={alt}>
    <div class="animated-cover__placeholder-frame"></div>
    <div class="animated-cover__placeholder-center">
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

  .animated-cover {
    position: relative;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    border-radius: var(--radius);
  }

  .animated-cover--placeholder {
    border: 1px solid rgb(10 10 10 / 0.1);
    background: linear-gradient(145deg, #19191d 0%, #101014 62%, #07080a 100%);
  }

  .animated-cover__image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform var(--duration-base, 300ms) var(--ease-out);
  }

  .animated-cover__overlay {
    position: absolute;
    inset: 0;
    background-image: linear-gradient(to top, rgb(0 0 0 / 0.6), transparent, transparent);
  }

  .animated-cover__placeholder-frame {
    position: absolute;
    inset: var(--space-4);
    border-radius: 0.38rem;
    border: 1px solid rgb(255 255 255 / 0.1);
    background: rgb(255 255 255 / 0.03);
  }

  .animated-cover__placeholder-center {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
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
