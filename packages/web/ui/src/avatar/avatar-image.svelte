<script lang="ts">
  import { Avatar as AvatarPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: AvatarPrimitive.ImageProps = $props();
</script>

<AvatarPrimitive.Image
  bind:ref
  data-slot="avatar-image"
  class="ui-avatar-image {className ?? ''}"
  {...restProps}
/>

<style>
  :global(.ui-avatar-image) {
    aspect-ratio: 1 / 1;
    width: 100%;
    height: 100%;
  }
</style>
