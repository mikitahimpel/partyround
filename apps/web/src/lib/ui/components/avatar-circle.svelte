<script lang="ts">
  import { getAvatarColor, getInitials } from "$lib/ui/utils/avatar-color";

  type Props = {
    name: string;
    size?: "sm" | "md" | "lg";
  };
  let { name, size = "md" }: Props = $props();

  const color = $derived(getAvatarColor(name));
  const initials = $derived(getInitials(name));
</script>

<div
  class="avatar-circle size-{size}"
  style="background-color: {color}"
>
  {initials}
</div>

<style>
  .avatar-circle {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-full);
    font-weight: var(--font-bold);
    color: #ffffff;
    flex-shrink: 0;
  }
  .size-sm {
    width: var(--space-7);
    height: var(--space-7);
    font-size: var(--text-xs);
  }
  .size-md {
    width: var(--space-9);
    height: var(--space-9);
    font-size: var(--text-sm);
  }
  .size-lg {
    width: var(--space-12);
    height: var(--space-12);
    font-size: var(--text-lg);
  }
</style>
