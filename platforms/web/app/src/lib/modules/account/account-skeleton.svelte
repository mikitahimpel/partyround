<script lang="ts">
  import { KeyRound, Mail } from "@lucide/svelte";
  import { RowList, RowSkeleton } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";
</script>

<!-- The account's two cards while they load: their real headings, and their rows greyed out in
     place, so nothing moves when the account arrives. -->
<div class="account-skeleton" aria-busy="true" aria-label={m.account_loading()}>
  <Section title={m.account_methods_title()} description={m.account_methods_subtitle()}>
    {#snippet media()}<KeyRound aria-hidden="true" />{/snippet}
    <RowList>
      <RowSkeleton />
      <RowSkeleton />
    </RowList>
  </Section>
  <Section title={m.account_email_title()}>
    {#snippet media()}<Mail aria-hidden="true" />{/snippet}
    <RowList>
      <RowSkeleton badge />
    </RowList>
  </Section>
</div>

<style>
  .account-skeleton {
    display: grid;
    gap: var(--page-gap);
  }
</style>
