<script lang="ts">
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { packAtom } from "@partyround/client-session";
  import { Alert, LoadingState } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import { PackScreen, type PackView, PlayPackButton } from "$lib/modules/library";
  import * as m from "$lib/paraglide/messages";

  const registry = getAtomRegistry();
  const packId = $derived(page.params.packId ?? "");
  const result = $derived(fromAtom(packAtom(packId), registry));
  const pack = $derived(Option.getOrNull(AsyncResult.value(result.current)));
  // The view lives in the address, so a host can keep a link to a pack's questions alone.
  const view = $derived<PackView>(
    page.url.searchParams.get("view") === "questions" ? "questions" : "editor",
  );

  function showView(next: PackView) {
    const url = new URL(page.url.href);
    if (next === "questions") url.searchParams.set("view", next);
    else url.searchParams.delete("view");
    void goto(url, { replace: true, reset: false });
  }
</script>

<svelte:head>
  <title>{pack ? `${pack.title} · ${m.library_title()}` : m.library_head_title()}</title>
</svelte:head>

<AppPage width="narrow">
  <AppPageHeader
    eyebrow={m.library_eyebrow()}
    title={pack?.title ?? m.library_title()}
    backHref="/app/library"
    backLabel={m.library_back()}
  >
    {#snippet actions()}
      {#if pack}<PlayPackButton {pack} />{/if}
    {/snippet}
  </AppPageHeader>
  {#if pack}
    {#key pack.id}
      <PackScreen {pack} {view} onViewChange={showView} />
    {/key}
  {:else if AsyncResult.isFailure(result.current)}
    <Alert>
      {m.library_pack_missing()}
      <Button variant="link" onclick={() => registry.refresh(packAtom(packId))}>
        {m.dashboard_rooms_retry()}
      </Button>
    </Alert>
  {:else}
    <DelayedLoading>
      <LoadingState>{m.library_loading()}</LoadingState>
    </DelayedLoading>
  {/if}
</AppPage>
