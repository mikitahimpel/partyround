<script lang="ts">
  import { Button } from "$lib/ui/components/button";
  import { Gamepad2 } from "@lucide/svelte";
  import * as m from "$lib/paraglide/messages";
</script>

<div class="empty-room-state">
  <div class="empty-room-state__icon">
    <Gamepad2 />
  </div>
  <div class="space-y-1 text-center">
    <p>{m.dashboard_empty_title()}</p>
    <span>{m.dashboard_empty_subtitle()}</span>
  </div>
  <Button href="/app/room/create">{m.dashboard_empty_cta()}</Button>
</div>
