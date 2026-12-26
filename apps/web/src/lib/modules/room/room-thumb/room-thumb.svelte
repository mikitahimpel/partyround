<script lang="ts" module>
  const PALETTE = {
    ink: "#101014",
    sand: "#f5f4ef",
    orange: "#ff6a3d",
    cyan: "#23b7d2",
    yellow: "#f5d75c",
    purple: "#7a5cff",
    gold: "#f5b700",
  } as const;

  type PaletteKey = keyof typeof PALETTE;

  const PAIRS: [PaletteKey, PaletteKey][] = [
    ["cyan", "purple"],
    ["orange", "yellow"],
    ["purple", "orange"],
    ["cyan", "yellow"],
    ["orange", "cyan"],
    ["yellow", "purple"],
    ["gold", "cyan"],
    ["purple", "cyan"],
  ];

  function hash(input: string) {
    let h = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = (h * 0x01000193) >>> 0;
    }
    return h;
  }
</script>

<script lang="ts">
  import type { GameModeId } from "@partyround/schema";

  type Mode = GameModeId;

  type Props = {
    code: string | null | undefined;
    mode: Mode;
    fallback?: boolean;
  };

  let { code, mode, fallback = false }: Props = $props();

  const normalizedCode = $derived((code ?? "").toUpperCase());
  const isFallback = $derived(fallback || normalizedCode.length === 0);

  const tile = $derived.by(() => {
    if (isFallback) return null;
    const h = hash(normalizedCode);
    const pair = PAIRS[h % PAIRS.length];
    return {
      c1: PALETTE[pair[0]],
      c2: PALETTE[pair[1]],
      rot: (h >>> 3) % 4,
      split: 24 + ((h >>> 7) % 17),
      initials: normalizedCode.slice(0, 2),
      accent: mode === "who-am-i" ? PALETTE.orange : PALETTE.cyan,
      clipId: `room-thumb-clip-${normalizedCode}-${h.toString(36)}`,
    };
  });
</script>

<span class="room-thumb" class:is-fallback={isFallback} aria-hidden="true">
  {#if isFallback}
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient
          id="room-thumb-fallback"
          x1="0"
          y1="0"
          x2="64"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stop-color="#1c1c22" />
          <stop offset="1" stop-color="#0d0c10" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill="url(#room-thumb-fallback)" />
      <g transform="translate(-8 -8) scale(1.4)">
        {#if mode === "who-am-i"}
          <g transform="translate(40 40)">
            <rect x="-9" y="-11" width="18" height="22" rx="3" fill={PALETTE.sand} opacity="0.95" />
            <circle cx="0" cy="-3" r="2.6" fill={PALETTE.ink} opacity="0.55" />
            <path d="M-5 7 Q0 1 5 7" fill={PALETTE.ink} opacity="0.55" />
          </g>
        {:else}
          <g transform="translate(40 40)">
            <rect x="-10" y="-10" width="20" height="20" rx="3" fill={PALETTE.sand} opacity="0.95" />
            <text
              x="0"
              y="5"
              text-anchor="middle"
              font-family="'ClashDisplay-Variable', system-ui, sans-serif"
              font-weight="700"
              font-size="16"
              fill={PALETTE.ink}
              opacity="0.7">?</text
            >
          </g>
        {/if}
      </g>
      <text
        x="32"
        y="56"
        text-anchor="middle"
        font-family="Inter, system-ui, sans-serif"
        font-weight="720"
        font-size="6.5"
        letter-spacing="0"
        fill="rgba(255,255,255,0.45)">NO THUMB</text
      >
    </svg>
  {:else if tile}
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id={tile.clipId}>
          <rect width="64" height="64" />
        </clipPath>
      </defs>
      <g clip-path="url(#{tile.clipId})" transform="rotate({tile.rot * 90} 32 32)">
        <rect width="64" height="64" fill={tile.c1} />
        <polygon points="0,64 64,{tile.split} 64,64" fill={tile.c2} />
        <rect width="64" height="64" fill="none" stroke="rgba(16,16,20,0.10)" />
      </g>
      <circle cx="52" cy="12" r="4.5" fill={PALETTE.ink} />
      <circle cx="52" cy="12" r="3" fill={tile.accent} />
      <text
        x="32"
        y="40"
        text-anchor="middle"
        font-family="'ClashDisplay-Variable', system-ui, sans-serif"
        font-weight="700"
        font-size="22"
        letter-spacing="0"
        fill={PALETTE.ink}>{tile.initials}</text
      >
    </svg>
  {/if}
</span>

<style>
  .room-thumb {
    position: relative;
    display: block;
    width: var(--room-thumb-size, 3.25rem);
    height: var(--room-thumb-size, 3.25rem);
    flex-shrink: 0;
    overflow: hidden;
    background: #f1efe9;
    border: 1px solid rgba(16, 16, 20, 0.08);
    border-radius: var(--room-thumb-radius, 0.78rem);
    box-shadow: var(
      --room-thumb-shadow,
      0 12px 22px rgba(16, 16, 20, 0.08),
      inset 0 0 0 1px rgba(255, 255, 255, 0.5)
    );
  }

  .room-thumb::after {
    position: absolute;
    inset: 0;
    pointer-events: none;
    content: "";
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.3), transparent 42%, rgba(16, 16, 20, 0.08));
    mix-blend-mode: soft-light;
  }

  .room-thumb.is-fallback {
    background: linear-gradient(135deg, #1c1c22 0%, #0d0c10 100%);
    color: #f6f4ef;
  }

  .room-thumb svg {
    display: block;
    width: 100%;
    height: 100%;
  }
</style>
