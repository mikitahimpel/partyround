<script lang="ts">
  import { getAvatarColor, getInitials } from "$lib/ui/utils/avatar-color";

  type Props = {
    name: string;
    size?: "sm" | "md" | "lg";
  };
  let { name, size = "md" }: Props = $props();

  const color = $derived(getAvatarColor(name));
  const initials = $derived(getInitials(name));
  const sizeClass = $derived(
    size === "sm" ? "w-7 h-7 text-xs" :
    size === "lg" ? "w-12 h-12 text-lg" :
    "w-9 h-9 text-sm"
  );
</script>

<div
  class="rounded-full flex items-center justify-center font-bold text-white shrink-0 {sizeClass}"
  style="background-color: {color}"
>
  {initials}
</div>
