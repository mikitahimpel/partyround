<script lang="ts">
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { ClaudeOffer } from "$lib/modules/claude";
  import { NightScreen } from "$lib/modules/library";
  import * as m from "$lib/paraglide/messages";
</script>

<svelte:head>
  <title>{m.nights_new_head_title()}</title>
</svelte:head>

<AppPage width="narrow">
  <AppPageHeader
    eyebrow={m.nights_eyebrow()}
    title={m.nights_new()}
    subtitle={m.nights_builder_subtitle()}
    backHref="/app/nights"
    backLabel={m.nights_back()}
  />
  <NightScreen />
  <ClaudeOffer />
</AppPage>
