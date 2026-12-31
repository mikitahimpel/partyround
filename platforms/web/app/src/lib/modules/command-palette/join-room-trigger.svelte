<script lang="ts">
  import type { Snippet } from "svelte";
  import { openJoinDialog } from "./join-dialog.svelte";

  type Props = {
    class?: string;
    children: Snippet;
  };

  let { class: className = "", children }: Props = $props();
</script>

<!-- A text-styled way into the one join dialog (the landing, the public footer). -->
<button type="button" class={className} aria-haspopup="dialog" onclick={openJoinDialog}>
  {@render children()}
</button>
