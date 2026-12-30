<script lang="ts">
  import { type Cause, Exit } from "effect";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { ACCOUNT_SIGN_IN_KEY, setPasswordAtom } from "@partyround/client-session";
  import { PASSWORD_MIN_LENGTH } from "@partyround/protocol-auth";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    onDone: () => void;
    onCancel: () => void;
    onFailed: (cause: Cause.Cause<unknown>) => void;
  };

  let { onDone, onCancel, onFailed }: Props = $props();

  const save = useAtomAction(setPasswordAtom);
  let password = $state("");
  let revealed = $state(false);
  const tooShort = $derived(password.length < PASSWORD_MIN_LENGTH);

  async function submit() {
    revealed = true;
    if (tooShort || save.isRunning) return;
    const exit = await save.trigger({
      payload: { password },
      reactivityKeys: [ACCOUNT_SIGN_IN_KEY],
    });
    if (Exit.isFailure(exit)) {
      onFailed(exit.cause);
      return;
    }
    onDone();
  }
</script>

<form
  class="set-password"
  novalidate
  onsubmit={(event) => {
    event.preventDefault();
    void submit();
  }}
>
  <Field
    id="new-password"
    label={m.account_password_label()}
    help={m.account_password_help()}
    error={revealed && tooShort ? m.account_password_too_short() : undefined}
  >
    {#snippet children(attributes)}
      <Input {...attributes} type="password" autocomplete="new-password" bind:value={password} />
    {/snippet}
  </Field>
  <div class="set-password__actions">
    <Button type="submit" size="sm" disabled={save.isRunning}>
      {save.isRunning ? m.account_password_saving() : m.account_password_save()}
    </Button>
    <Button type="button" variant="secondary" size="sm" onclick={onCancel}>
      {m.account_password_cancel()}
    </Button>
  </div>
</form>

<style>
  .set-password {
    display: grid;
    gap: var(--form-gap);
  }

  .set-password__actions {
    display: flex;
    gap: var(--space-2);
  }
</style>
