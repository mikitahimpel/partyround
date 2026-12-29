<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import StatusBadge from "./status-badge.svelte";

  /** The one look for "live": a room in play, a connected socket, a game you can join now. */
  type Props = HTMLAttributes<HTMLSpanElement>;

  let { children, ...restProps }: Props = $props();
</script>

<StatusBadge variant="success" pulse {...restProps}>{@render children?.()}</StatusBadge>
