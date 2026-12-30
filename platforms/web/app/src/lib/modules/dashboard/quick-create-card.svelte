<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
  import { SegmentedControl } from "@partyround/ui/segmented-control";
  import * as m from "$lib/paraglide/messages";
  import { quickCreateModes } from "./quick-create-modes";

  const modes = quickCreateModes();

  let mode = $state<string>(modes[0].value);
  const meta = $derived(modes.find((option) => option.value === mode)?.meta);
</script>

<!-- A GET form: SvelteKit routes it client-side to the create page with ?name=&mode=. -->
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

    <Field
      id="quick-mode"
      kind="group"
      label={m.dashboard_quick_mode_label()}
      help={meta}
    >
      {#snippet children()}
        <SegmentedControl
          options={modes}
          bind:value={mode}
          width="fill"
          label={m.dashboard_quick_mode_label()}
        />
        <input type="hidden" name="mode" value={mode} />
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
