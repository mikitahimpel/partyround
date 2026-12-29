<script lang="ts">
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { page } from "$app/state";
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { packAtom } from "@partyround/client-session";
  import { Alert, LoadingState } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import { draftOf, PackEditorScreen } from "$lib/modules/library";
  import * as m from "$lib/paraglide/messages";

  const registry = getAtomRegistry();
  const packId = $derived(page.params.packId ?? "");
  const result = $derived(fromAtom(packAtom(packId), registry));
  const pack = $derived(Option.getOrNull(AsyncResult.value(result.current)));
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
  />
  {#if pack}
    {#key pack.id}
      <PackEditorScreen initial={draftOf(pack)} {pack} />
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
