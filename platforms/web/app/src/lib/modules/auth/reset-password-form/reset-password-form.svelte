<script lang="ts">
  import { untrack } from "svelte";
  import { Exit } from "effect";
  import { page } from "$app/state";
  import { ArrowRight, CircleAlert } from "@lucide/svelte";
  import { useAtomAction } from "@partyround/atom-svelte";
  import { Button } from "@partyround/ui/button";
  import { resetPasswordAtom } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import AuthField from "../auth-field.svelte";
  import AuthPanel from "../auth-panel/auth-panel.svelte";
  import AuthSubmitButton from "../auth-submit-button/auth-submit-button.svelte";
  import { AuthFieldSchemas } from "../auth-validation";
  import { createFormField } from "../form-field.svelte";
  import { FORGOT_PASSWORD_PATH, localizedAuthHref, resetLinkOf } from "../password-reset";

  const reset = useAtomAction(resetPasswordAtom);
  const password = createFormField(AuthFieldSchemas.newPassword);
  const link = untrack(() => resetLinkOf(page.url.searchParams));
  let state = $state<"form" | "done" | "invalid">(link._tag === "Token" ? "form" : "invalid");

  async function handleSubmit() {
    password.reveal();
    if (link._tag !== "Token" || password.error || reset.isRunning) return;
    const exit = await reset.trigger({ token: link.token, newPassword: password.value });
    state = Exit.isFailure(exit) ? "invalid" : "done";
  }
</script>

<AuthPanel title={m.auth_reset_title()} subtitle={m.auth_reset_subtitle()}>
  {#if state === "done"}
    <p class="auth-panel__helper" role="status">{m.auth_reset_done()}</p>
    <Button href={localizedAuthHref("/login")} size="lg">{m.auth_reset_sign_in()}</Button>
  {:else if state === "invalid"}
    <p class="auth-panel__error auth-panel__error--banner" role="alert">
      <CircleAlert aria-hidden="true" />
      <span>{m.auth_reset_invalid()}</span>
    </p>
    <Button href={localizedAuthHref(FORGOT_PASSWORD_PATH)} variant="secondary" size="lg">
      {m.auth_reset_request_again()}
    </Button>
  {:else}
    <form
      class="auth-panel__form"
      novalidate
      onsubmit={(e) => {
        e.preventDefault();
        void handleSubmit();
      }}
    >
      <AuthField
        id="new-password"
        type="password"
        autocomplete="new-password"
        label={m.account_password_label()}
        placeholder="••••••••"
        field={password}
      />
      <AuthSubmitButton disabled={reset.isRunning}>
        {reset.isRunning ? m.auth_reset_saving() : m.auth_reset_submit()}
        <ArrowRight />
      </AuthSubmitButton>
    </form>
  {/if}
</AuthPanel>
