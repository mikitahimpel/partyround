<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
  import { SegmentedControl, type SegmentedOption } from "@partyround/ui/segmented-control";
  import * as m from "$lib/paraglide/messages";

  const MODE_OPTIONS: ReadonlyArray<SegmentedOption> = [
    { value: "who-am-i", label: m.dashboard_quick_mode_whoami_name() },
    { value: "quiz", label: m.dashboard_quick_mode_quiz_name() },
  ];

  const MODE_META: Record<string, () => string> = {
    "who-am-i": m.dashboard_quick_mode_whoami_meta,
    quiz: m.dashboard_quick_mode_quiz_meta,
  };

  let mode = $state("who-am-i");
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
      help={MODE_META[mode]?.()}
    >
      {#snippet children()}
        <SegmentedControl
          options={MODE_OPTIONS}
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
