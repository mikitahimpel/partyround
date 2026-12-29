<script lang="ts">
  import { AppPage } from "$lib/components/layout";
  import { NightScreen, PageHeader } from "$lib/modules/library";
  import * as m from "$lib/paraglide/messages";
</script>

<svelte:head>
  <title>{m.nights_new_head_title()}</title>
</svelte:head>

<AppPage width="narrow">
  <PageHeader
    eyebrow={m.nights_eyebrow()}
    title={m.nights_new()}
    subtitle={m.nights_builder_subtitle()}
    backHref="/app/nights"
    backLabel={m.nights_back()}
  />
  <NightScreen />
</AppPage>
