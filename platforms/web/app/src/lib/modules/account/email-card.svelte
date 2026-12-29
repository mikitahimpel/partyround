<script lang="ts">
  import { Exit } from "effect";
  import { Mail } from "@lucide/svelte";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { sendVerificationEmailAtom } from "@partyround/client-session";
  import { Badge } from "@partyround/ui/badge";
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

  <div class="email">
    <div class="email__row">
      <strong>{view.email}</strong>
      {#if view.emailVerified}
        <Badge variant="success">{m.account_email_verified()}</Badge>
      {:else}
        <Badge variant="warning">{m.account_email_unverified()}</Badge>
      {/if}
    </div>
    {#if !view.emailVerified}
      <p>{m.account_email_unverified_body()}</p>
    {/if}
    {#if view.canConfirmEmail}
      <div>
        <Button variant="secondary" size="sm" disabled={send.isRunning || sent} onclick={sendLink}>
          {send.isRunning ? m.account_email_sending() : m.account_email_send()}
        </Button>
      </div>
    {/if}
  </div>
</Section>

<style>
  .email {
    display: grid;
    gap: var(--space-3);
  }

  .email__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }

  .email__row strong {
    overflow-wrap: anywhere;
    color: var(--color-foreground);
    font-size: var(--text-body);
  }

  .email p {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }
</style>
