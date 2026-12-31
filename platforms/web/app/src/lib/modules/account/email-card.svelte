<script lang="ts">
  import { Exit } from "effect";
  import { Check, Mail } from "@lucide/svelte";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { sendVerificationEmailAtom } from "@partyround/client-session";
  import { Row, RowList } from "@partyround/ui/row";
  import { Button } from "@partyround/ui/button";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";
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

<Section title={m.account_email_title()}>
  {#snippet media()}<Mail aria-hidden="true" />{/snippet}

  <!-- The address is a row on the card's text edge: its state under it (a check when confirmed),
       and the one step, sending the link again, on the trailing edge. -->
  <RowList>
    <Row title={view.email} wrapDetail indented>
      {#snippet detail()}
        {#if view.emailVerified}
          <span class="email__verified">
            <Check size="1em" aria-hidden="true" />{m.account_email_verified()}
          </span>
        {:else}
          <span class="email__unverified">{m.account_email_unverified()}</span>
          · {m.account_email_unverified_body()}
        {/if}
      {/snippet}
      {#snippet trailing()}
        {#if view.canConfirmEmail}
          <Button variant="secondary" size="sm" disabled={send.isRunning || sent} onclick={sendLink}>
            {send.isRunning ? m.account_email_sending() : m.account_email_send()}
          </Button>
        {/if}
      {/snippet}
    </Row>
  </RowList>
</Section>

<style>
  .email__verified {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--color-success);
  }

  .email__unverified {
    color: var(--color-warning);
  }
</style>
