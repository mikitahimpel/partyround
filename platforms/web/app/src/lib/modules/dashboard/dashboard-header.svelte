<script lang="ts">
  import { Plus } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { AppPageHeader } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";
</script>

<AppPageHeader title={m.dashboard_title()} subtitle={m.dashboard_subtitle()}>
  {#snippet actions()}
    <Button href="/app/room/create">
      <Plus aria-hidden="true" />
      {m.dashboard_new_room()}
    </Button>
  {/snippet}
</AppPageHeader>
