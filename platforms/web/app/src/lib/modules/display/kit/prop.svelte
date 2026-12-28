<script lang="ts">
  import type { Snippet } from "svelte";
  import { faceFrame, fitProp, propShapes, type PropName, type Size } from "@partyround/display-model";
  import { propUrls } from "./prop-urls";

  type Props = {
    name: PropName;
    /** The box the prop fits inside; it keeps its own proportions. */
    box: Size;
    dimmed?: boolean;
    style?: string;
    /** Printed on the prop's face, which must have one measured in `propShapes`. */
    face?: Snippet;
  };
  let { name, box, dimmed = false, style = "", face }: Props = $props();

  const size = $derived(fitProp(name, box));
  const shape = $derived(propShapes[name].face);
  const frame = $derived(shape === null ? null : faceFrame(shape, size));
</script>

<!-- One of the website's 3D props, with optional text laid exactly on its face. -->
<div
  class={["prop", { dimmed }]}
  style="width: {size.width}px; height: {size.height}px; {style}"
>
  <img src={propUrls[name]} alt="" width={size.width} height={size.height} draggable="false" />
  {#if face !== undefined && frame !== null}
    <div
      class="face"
      style="left: {frame.left}px; top: {frame.top}px; width: {frame.width}px;
        height: {frame.height}px; transform: rotate({frame.rotation}deg)"
    >
      {@render face()}
    </div>
  {/if}
</div>

<style>
  .prop {
    position: relative;
    flex: none;
  }

  .prop img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    user-select: none;
  }

  /* A prop that stands for something lost or not here yet is drawn faded. */
  .dimmed {
    opacity: 0.35;
  }

  .face {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
  }
</style>
