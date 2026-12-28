<script lang="ts">
  import { stageColors, type MarkName } from "@partyround/display-model";
  import type { StatusLook, StatusTone } from "@partyround/client-display";
  import { stageIn } from "../kit/motion";
  import PropMoment from "../kit/prop-moment.svelte";

  // A calm moment carries the logo; trouble keeps its warning colour.
  const toneLeads: Readonly<Record<StatusTone, { dot?: string; mark?: MarkName }>> = {
    game: { mark: "partyround" },
    warning: { dot: stageColors.warning },
    danger: { dot: stageColors.danger },
  };

  let { look }: { look: StatusLook } = $props();
</script>

<!-- A moment between rooms, composed around a prop: what is happening and what comes next. -->
<div class="fill" in:stageIn>
  <PropMoment
    prop={look.prop}
    title={look.title}
    detail={look.detail}
    eyebrow={{ label: look.eyebrow, ...toneLeads[look.tone ?? "game"] }}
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
