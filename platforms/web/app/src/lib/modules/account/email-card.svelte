<script lang="ts">
  import { Exit } from "effect";
  import { AtSign, Mail } from "@lucide/svelte";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { sendVerificationEmailAtom } from "@partyround/client-session";
  import { Badge } from "@partyround/ui/badge";
  import { Button } from "@partyround/ui/button";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";
  import AccountNote from "./account-note.svelte";
  import type { AccountView } from "./account-view";

  type Props = {
    view: AccountView;
    onNotice: (notice: { readonly kind: "done" | "error"; readonly text: string }) => void;
  };

  let { view, onNotice }: Props = $props();

  const send = useAtomAction(sendVerificationEmailAtom);
  let sent = $state(false);

  async function sendLink() {
    if (send.isRunning) return;
    const exit = await send.trigger({});
    if (Exit.isFailure(exit)) {
      onNotice({ kind: "error", text: m.account_error() });
      return;
    }
    sent = true;
    onNotice({ kind: "done", text: m.account_email_sent({ email: view.email }) });
  }
</script>

<Section title={m.account_email_title()} footer={view.canConfirmEmail ? sendStep : undefined}>
  {#snippet media()}<Mail aria-hidden="true" />{/snippet}

  <!-- The same scheme as the sign-in methods: the address is a row in the header icon's column,
       its state a badge on the trailing edge. An address still to confirm says why in a note
       on the rows' text edge, and the step that confirms it closes the card. -->
  <RowList>
    <Row title={view.email} wrapTitle stackTrailing>
      {#snippet leading()}<AtSign aria-hidden="true" />{/snippet}
      {#snippet trailing()}
        {#if view.emailVerified}
          <Badge variant="success">{m.account_email_verified()}</Badge>
        {:else}
          <Badge variant="warning">{m.account_email_unverified()}</Badge>
        {/if}
      {/snippet}
    </Row>
  </RowList>
  {#if !view.emailVerified}
    <AccountNote>{m.account_email_unverified_body()}</AccountNote>
  {/if}
</Section>

{#snippet sendStep()}
  <Button variant="secondary" disabled={send.isRunning || sent} onclick={sendLink}>
    {send.isRunning ? m.account_email_sending() : m.account_email_send()}
  </Button>
{/snippet}
