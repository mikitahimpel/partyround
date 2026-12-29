<script lang="ts">
  import { onDestroy, onMount, untrack } from "svelte";
  import { AsyncResult } from "effect/reactivity";
  import { page } from "$app/state";
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { accountSignInAtom } from "@partyround/client-session";
  import { Alert, LoadingState } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import * as m from "$lib/paraglide/messages";
  import { accountViewOf } from "./account-view";
  import EmailCard from "./email-card.svelte";
  import { linkOutcomeOf, type LinkOutcome } from "./link-return";
  import SignInMethodsCard from "./sign-in-methods-card.svelte";

  type Notice = { readonly kind: "done" | "error"; readonly text: string };

  // The recent-sign-in window closes while the page is open; a coarse clock is enough for it.
  const CLOCK_TICK_MS = 15_000;

  const registry = getAtomRegistry();
  const signIn = fromAtom(accountSignInAtom, registry);
  let now = $state(Date.now());
  let clock: ReturnType<typeof setInterval> | null = null;

  onMount(() => {
    clock = setInterval(() => (now = Date.now()), CLOCK_TICK_MS);
  });
  onDestroy(() => {
    if (clock !== null) clearInterval(clock);
  });

  const view = $derived(
    AsyncResult.isSuccess(signIn.current) ? accountViewOf(signIn.current.value, now) : null,
  );

  const linkNotice = (outcome: LinkOutcome, email: string): Notice => {
    if (outcome === "linked") return { kind: "done", text: m.account_link_done() };
    if (outcome === "email-mismatch") {
      return { kind: "error", text: m.account_link_email_mismatch({ email }) };
    }
    if (outcome === "linked-elsewhere") return { kind: "error", text: m.account_link_elsewhere() };
    return { kind: "error", text: m.account_link_failed() };
  };

  // A return from Google carries how linking went; it is read once, on arrival.
  const linkOutcome = untrack(() => linkOutcomeOf(page.url.searchParams));
  let notice = $state<Notice | null>(null);
  const shownNotice = $derived(
    notice ?? (linkOutcome && view ? linkNotice(linkOutcome, view.email) : null),
  );
</script>

<AppPage>
  <div class="account">
    <AppPageHeader title={m.account_title()} subtitle={m.account_subtitle()} />

    {#if shownNotice}
      <Alert variant={shownNotice.kind === "error" ? "error" : "default"}>{shownNotice.text}</Alert>
    {/if}

    {#if view}
      <SignInMethodsCard {view} onNotice={(next) => (notice = next)} />
      <EmailCard {view} onNotice={(next) => (notice = next)} />
    {:else if AsyncResult.isFailure(signIn.current)}
      <Alert variant="error">
        <div class="account__failed">
          <span>{m.account_load_error()}</span>
          <Button
            variant="secondary"
            size="sm"
            onclick={() => registry.refresh(accountSignInAtom)}
          >
            {m.account_retry()}
          </Button>
        </div>
      </Alert>
    {:else}
      <DelayedLoading>
        <LoadingState>{m.account_loading()}</LoadingState>
      </DelayedLoading>
    {/if}
  </div>
</AppPage>

<style>
  .account {
    display: grid;
    gap: var(--page-gap);
    width: 100%;
    max-width: 40rem;
  }

  .account__failed {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }
</style>
