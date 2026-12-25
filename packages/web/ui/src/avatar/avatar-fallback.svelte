<script lang="ts">
  import { Avatar as AvatarPrimitive } from "bits-ui";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: AvatarPrimitive.FallbackProps = $props();
</script>

<AvatarPrimitive.Fallback
  bind:ref
  data-slot="avatar-fallback"
  class="ui-avatar-fallback font-clash {className ?? ''}"
  {...restProps}
/>

<style>
  :global(.ui-avatar-fallback) {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    background: var(--color-fill-active);
    color: var(--color-foreground-muted);
    font-size: calc(var(--avatar-size, var(--space-8)) * 0.4);
    font-weight: var(--font-weight-semibold);
  }
</style>
