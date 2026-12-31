<script lang="ts">
  import Info from "@lucide/svelte/icons/info";
  import { Row } from "@partyround/ui/row";
  import * as m from "$lib/paraglide/messages";
</script>

<!-- A row of the card's own list: the info mark in the rows' icon column and why the actions
     below are away; the way back to them is the card's header action. -->
<Row title={m.account_recent_title()} detail={m.account_recent_body()} wrapDetail>
  {#snippet leading()}<Info aria-hidden="true" />{/snippet}
</Row>
