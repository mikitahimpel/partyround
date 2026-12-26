<script lang="ts" module>
  const PLAYER_COLOR_COUNT = 8;
  const CORNERS = ["top-left", "top-right", "bottom-right", "bottom-left"] as const;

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

  type Props = {
    code: string | null | undefined;
    mode: GameModeId;
    muted?: boolean;
  };

  let { code, mode, muted = false }: Props = $props();

  const seed = $derived(hash((code ?? mode).toUpperCase()));
  const primary = $derived((seed % PLAYER_COLOR_COUNT) + 1);
  const secondary = $derived((((seed >>> 4) + 3) % PLAYER_COLOR_COUNT) + 1);
  const corner = $derived(CORNERS[(seed >>> 9) % CORNERS.length]);
</script>

<span
  class={["room-thumb", `room-thumb--${mode}`, `corner-${corner}`, muted && "is-muted"]}
  style:--thumb-primary="var(--color-player-{primary})"
  style:--thumb-secondary="var(--color-player-{secondary})"
  aria-hidden="true"
>
  <i class="room-thumb__shape"></i>
  <i class="room-thumb__chip"></i>
</span>

<style>
  .room-thumb {
    position: relative;
    display: block;
    flex-shrink: 0;
    width: var(--room-thumb-size, var(--space-10));
    height: var(--room-thumb-size, var(--space-10));
    overflow: hidden;
    background: color-mix(in oklch, var(--thumb-primary) 14%, transparent);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  .room-thumb__shape,
  .room-thumb__chip {
    position: absolute;
  }

  /* The mode decides the shape: a head for Who Am I, a card for quiz-like modes. */
  .room-thumb__shape {
    width: 62%;
    height: 62%;
    background: var(--thumb-primary);
    border-radius: var(--radius-full);
  }

  .room-thumb--quiz .room-thumb__shape,
  .room-thumb--signal .room-thumb__shape {
    border-radius: var(--radius-sm);
    transform: rotate(-8deg);
  }

  .room-thumb__chip {
    width: 26%;
    height: 26%;
    background: var(--thumb-secondary);
    border-radius: var(--radius-xs);
  }

  .corner-top-left .room-thumb__shape {
    top: 12%;
    left: 12%;
  }

  .corner-top-left .room-thumb__chip {
    right: 14%;
    bottom: 14%;
  }

  .corner-top-right .room-thumb__shape {
    top: 12%;
    right: 12%;
  }

  .corner-top-right .room-thumb__chip {
    bottom: 14%;
    left: 14%;
  }

  .corner-bottom-right .room-thumb__shape {
    right: 12%;
    bottom: 12%;
  }

  .corner-bottom-right .room-thumb__chip {
    top: 14%;
    left: 14%;
  }

  .corner-bottom-left .room-thumb__shape {
    bottom: 12%;
    left: 12%;
  }

  .corner-bottom-left .room-thumb__chip {
    top: 14%;
    right: 14%;
  }

  .room-thumb.is-muted {
    background: var(--color-fill);
  }

  .room-thumb.is-muted .room-thumb__shape,
  .room-thumb.is-muted .room-thumb__chip {
    background: var(--color-foreground-subtle);
    opacity: 0.5;
  }
</style>
