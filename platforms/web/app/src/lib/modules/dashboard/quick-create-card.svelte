<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";
</script>

<!-- A GET form: SvelteKit routes it client-side to the create page with ?name=. A room is a
     place: its games are chosen in its lobby. -->
<form action="/app/room/create" method="get">
  <Section title={m.dashboard_quick_heading()}>
    <Field id="quick-name" label={m.dashboard_quick_name_label()}>
      {#snippet children(attributes)}
        <Input
          {...attributes}
          name="name"
          autocomplete="off"
          placeholder={m.dashboard_quick_name_placeholder()}
        />
      {/snippet}
    </Field>

    <Button type="submit" variant="secondary" class="quick-create__submit">
      {m.dashboard_quick_open_lobby()}
      <ArrowRight aria-hidden="true" />
    </Button>
  </Section>
</form>

<style>
  :global(.quick-create__submit) {
    width: 100%;
  }
</style>
