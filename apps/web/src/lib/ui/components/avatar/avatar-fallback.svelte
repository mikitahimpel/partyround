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
    width: 100%;
    height: 100%;
    align-items: center;
    justify-content: center;
    border-radius: 1rem;
    background: var(--muted);
    font-weight: var(--font-bold);
    font-size: var(--text-2xl);
  }
</style>
