<script lang="ts">
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { page } from "$app/state";
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { nightAtom } from "@partyround/client-session";
  import { Alert, LoadingState } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { DelayedLoading } from "$lib/components/delayed-loading";
  import { NightScreen } from "$lib/modules/library";
  import * as m from "$lib/paraglide/messages";

  const registry = getAtomRegistry();
  const nightId = $derived(page.params.nightId ?? "");
  const result = $derived(fromAtom(nightAtom(nightId), registry));
  const night = $derived(Option.getOrNull(AsyncResult.value(result.current)));
</script>

<svelte:head>
  <title>{night ? `${night.title} · ${m.nights_title()}` : m.nights_head_title()}</title>
</svelte:head>

<AppPage width="narrow">
  <AppPageHeader
    eyebrow={m.nights_eyebrow()}
    title={night?.title ?? m.nights_title()}
    subtitle={m.nights_builder_subtitle()}
    backHref="/app/nights"
    backLabel={m.nights_back()}
  />
  {#if night}
    {#key night.id}
      <NightScreen {night} />
    {/key}
  {:else if AsyncResult.isFailure(result.current)}
    <Alert>
      {m.nights_missing()}
      <Button variant="link" onclick={() => registry.refresh(nightAtom(nightId))}>
        {m.dashboard_rooms_retry()}
      </Button>
    </Alert>
  {:else}
    <DelayedLoading>
      <LoadingState>{m.library_loading()}</LoadingState>
    </DelayedLoading>
  {/if}
</AppPage>
