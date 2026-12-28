<script lang="ts">
  import type { MarkName } from "@partyround/display-model";

  type Props = {
    /** A game's enamel token or the PartyRound logo. */
    name: MarkName;
    /** The square box, in any CSS length; it defaults to the parent's `--mark-size`. */
    size?: string;
    /** A closed or archived room: the token keeps its shape and gives up its colour. */
    muted?: boolean;
    class?: string;
  };

  let { name, size, muted = false, class: className = "" }: Props = $props();
</script>

<!-- Built by display-model's scripts/build-marks.sh from the colour tokens. -->
<img
  class={["mark", muted && "is-muted", className]}
  src="/images/marks/{name}.svg"
  alt=""
  aria-hidden="true"
  draggable="false"
  style:--mark-size={size}
/>

<style>
  .mark {
    display: block;
    flex-shrink: 0;
    width: var(--mark-size, var(--space-10));
    height: var(--mark-size, var(--space-10));
    user-select: none;
  }

  .mark.is-muted {
    filter: grayscale(1);
    opacity: 0.5;
  }
</style>
