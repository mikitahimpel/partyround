<script lang="ts">
  import { type Cause, Exit } from "effect";
  import { KeyRound } from "@lucide/svelte";
  import { page } from "$app/state";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { ACCOUNT_SIGN_IN_KEY, unlinkSignInMethodAtom } from "@partyround/client-session";
  import type { SignInProvider } from "@partyround/protocol-auth";
  import { Badge } from "@partyround/ui/badge";
  import { Button } from "@partyround/ui/button";
  import { Section } from "@partyround/ui/section";
  import { linkGoogleAtom } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import {
    accountFailureOf,
    type AccountFailure,
    type AccountView,
    type MethodRow,
  } from "./account-view";
  import { linkReturnUrls } from "./link-return";
  import RecentSignInNotice from "./recent-sign-in-notice.svelte";
  import SetPasswordForm from "./set-password-form.svelte";

  type Props = {
    view: AccountView;
    /** A message for the user after an action: what happened or what went wrong. */
    onNotice: (notice: { readonly kind: "done" | "error"; readonly text: string }) => void;
  };

  let { view, onNotice }: Props = $props();

  const unlink = useAtomAction(unlinkSignInMethodAtom);
  const linkGoogle = useAtomAction(linkGoogleAtom);
  // The page is leaving for Google; the button stays busy until the browser has gone.
  let leaving = $state(false);
  let settingPassword = $state(false);
  const busy = $derived(unlink.isRunning || linkGoogle.isRunning || leaving);

  const label: Record<SignInProvider, () => string> = {
    password: m.account_method_password,
    google: m.account_method_google,
  };
  const missing: Record<SignInProvider, () => string> = {
    password: m.account_method_password_missing,
    google: m.account_method_google_missing,
  };
  const unlinkConfirm: Record<SignInProvider, () => string> = {
    password: m.account_unlink_password_confirm,
    google: m.account_unlink_google_confirm,
  };

  const failureText: Record<AccountFailure, () => string> = {
    "recent-sign-in": m.account_recent_title,
    other: m.account_error,
  };
  const failed = (cause: Cause.Cause<unknown>) =>
    onNotice({ kind: "error", text: failureText[accountFailureOf(cause)]() });

  async function handleUnlink(row: MethodRow) {
    if (busy || row.methodId === null) return;
    if (!window.confirm(unlinkConfirm[row.provider]())) return;
    const exit = await unlink.trigger({
      params: { methodId: row.methodId },
      reactivityKeys: [ACCOUNT_SIGN_IN_KEY],
    });
    if (Exit.isFailure(exit)) failed(exit.cause);
  }

  async function handleLinkGoogle() {
    if (busy) return;
    const exit = await linkGoogle.trigger(linkReturnUrls(page.url.origin));
    if (Exit.isFailure(exit)) {
      failed(exit.cause);
      return;
    }
    leaving = true;
    window.location.assign(exit.value);
  }

  function passwordSaved() {
    settingPassword = false;
    onNotice({ kind: "done", text: m.account_password_saved({ email: view.email }) });
  }
</script>

<Section title={m.account_methods_title()} description={m.account_methods_subtitle()}>
  {#snippet media()}<KeyRound aria-hidden="true" />{/snippet}

  {#if !view.recent}
    <RecentSignInNotice />
  {/if}

  <ul class="methods">
    {#each view.rows as row (row.provider)}
      <li class="methods__row">
        <div class="methods__name">
          <strong>{label[row.provider]()}</strong>
          {#if row.methodId !== null}
            <Badge variant="success">{m.account_method_linked()}</Badge>
          {:else}
            <span class="methods__missing">{missing[row.provider]()}</span>
          {/if}
        </div>
        {#if row.methodId !== null && row.canUnlink}
          <Button
            variant="secondary"
            size="sm"
            disabled={busy || !view.recent}
            onclick={() => handleUnlink(row)}
          >
            {m.account_unlink()}
          </Button>
        {:else if row.provider === "google" && view.canLinkGoogle}
          <Button size="sm" disabled={busy || !view.recent} onclick={handleLinkGoogle}>
            {busy && leaving ? m.account_link_google_loading() : m.account_link_google()}
          </Button>
        {:else if row.provider === "password" && view.canSetPassword && !settingPassword}
          <Button size="sm" disabled={!view.recent} onclick={() => (settingPassword = true)}>
            {m.account_set_password()}
          </Button>
        {/if}
      </li>
    {/each}
  </ul>

  {#if settingPassword && view.recent}
    <SetPasswordForm
      onDone={passwordSaved}
      onCancel={() => (settingPassword = false)}
      onFailed={failed}
    />
  {/if}

  {#if view.lastMethod}
    <p class="methods__hint">{m.account_last_method_hint()}</p>
  {/if}
</Section>

<style>
  .methods {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .methods__row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--row-height);
    padding: var(--space-3);
    background: var(--color-surface-sunken);
    border-radius: var(--card-nested-radius);
  }

  .methods__name {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }

  .methods__name strong {
    color: var(--color-foreground);
    font-size: var(--text-body);
  }

  .methods__missing,
  .methods__hint {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }

  .methods__hint {
    margin: 0;
  }
</style>
