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
    width: var(--space-12);
    height: var(--space-12);
    flex-shrink: 0;
    overflow: hidden;
    border-radius: 1rem;
  }
</style>
