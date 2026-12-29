<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";

  type Props = {
    href: string;
    label: string;
    class?: string;
  };

  let { href, label, class: className }: Props = $props();
</script>

<!-- The one back control of the app: page headers and the room's header band both use it. -->
<Button {href} variant="outline" size="icon" aria-label={label} class={className}>
  <ArrowLeft aria-hidden="true" />
</Button>
