<script lang="ts">
  import { stageColors } from "@partyround/display-model";
</script>

<!-- The web's stand-in for tvOS's activity indicator: a ring turning in the muted ink. -->
<span class="busy" style:color={stageColors.textMuted} aria-hidden="true"></span>

<style>
  /* Three quarters of a ring, drawn as a fill: a conic sweep in the ink, masked to a band
     4 stage pixels wide. */
  .busy {
    --busy-size: 32px;
    --busy-band: 4px;
    flex: none;
    inline-size: var(--busy-size);
    block-size: var(--busy-size);
    background: conic-gradient(currentColor 0 75%, transparent 0);
    border-radius: 50%;
    mask: radial-gradient(
      farthest-side,
      transparent calc(100% - var(--busy-band)),
      currentColor calc(100% - var(--busy-band))
    );
    animation: spin 0.9s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(1turn);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .busy {
      animation-duration: 3s;
    }
  }
</style>
