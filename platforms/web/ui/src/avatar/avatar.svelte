<script lang="ts">
  import { Avatar as AvatarPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: AvatarPrimitive.RootProps = $props();
</script>

<AvatarPrimitive.Root
  bind:ref
  data-slot="avatar"
  class="ui-avatar {className ?? ''}"
  {...restProps}
/>

<style>
  :global(.ui-avatar) {
    position: relative;
    display: flex;
    flex-shrink: 0;
    width: var(--avatar-size, var(--space-8));
    height: var(--avatar-size, var(--space-8));
    overflow: hidden;
    border-radius: var(--radius-full);
    box-shadow: inset 0 0 0 1px var(--color-border);
  }
</style>
