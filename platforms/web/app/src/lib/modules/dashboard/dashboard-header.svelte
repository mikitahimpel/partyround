<script lang="ts">
  import { DoorOpen, Plus } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { AppPageHeader } from "$lib/components/layout";
  import { openJoinDialog } from "$lib/modules/command-palette";
  import * as m from "$lib/paraglide/messages";

</script>

<AppPageHeader title={m.dashboard_title()} subtitle={m.dashboard_subtitle()}>
  {#snippet actions()}
    <Button variant="secondary" aria-haspopup="dialog" onclick={openJoinDialog}>
      <DoorOpen aria-hidden="true" />
      {m.command_palette_join_room()}
    </Button>
    <Button href="/app/room/create">
      <Plus aria-hidden="true" />
      {m.dashboard_new_room()}
    </Button>
  {/snippet}
</AppPageHeader>
