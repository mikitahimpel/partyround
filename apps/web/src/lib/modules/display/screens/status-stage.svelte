<script lang="ts">
  import { stageColors } from "@partyround/display-model";
  import type { StatusLook, StatusTone } from "@partyround/display-screen";
  import { stageIn } from "../kit/motion";
  import PropMoment from "../kit/prop-moment.svelte";

  const toneDots: Readonly<Record<StatusTone, string>> = {
    game: stageColors.coral,
    warning: stageColors.warning,
    danger: stageColors.danger,
  };

  let { look }: { look: StatusLook } = $props();
</script>

<!-- A moment between rooms, composed around a prop: what is happening and what comes next. -->
<div class="fill" in:stageIn>
  <PropMoment
    prop={look.prop}
    title={look.title}
    detail={look.detail}
    eyebrow={{ label: look.eyebrow, dot: toneDots[look.tone ?? "game"] }}
    busy={look.busy}
    faded={look.faded}
  />
</div>

<style>
  .fill {
    display: flex;
    flex: 1;
    height: 100%;
  }
</style>
