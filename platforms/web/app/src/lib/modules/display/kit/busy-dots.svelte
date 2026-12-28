<script lang="ts">
  import { stageColors } from "@partyround/display-model";
</script>

<!-- The web's stand-in for tvOS's activity indicator: a ring turning in the muted ink. -->
<span class="busy" style="border-color: {stageColors.textMuted}" aria-hidden="true"></span>

<style>
  .busy {
    flex: none;
    width: 32px;
    height: 32px;
    border: 4px solid;
    border-right-color: transparent;
    border-radius: 50%;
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
