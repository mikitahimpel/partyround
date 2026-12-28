<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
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
<form class="quick-create" action="/app/room/create" method="get">
  <h2 class="quick-create__title">{m.dashboard_quick_heading()}</h2>

  <div class="quick-create__field">
    <Label for="quick-name">{m.dashboard_quick_name_label()}</Label>
    <Input
      id="quick-name"
      name="name"
      autocomplete="off"
      placeholder={m.dashboard_quick_name_placeholder()}
    />
  </div>

  <div class="quick-create__field">
    <span class="quick-create__label">{m.dashboard_quick_mode_label()}</span>
    <SegmentedControl
      options={MODE_OPTIONS}
      bind:value={mode}
      label={m.dashboard_quick_mode_label()}
      class="quick-create__modes"
    />
    <span class="quick-create__hint">{MODE_META[mode]?.()}</span>
    <input type="hidden" name="mode" value={mode} />
  </div>

  <Button type="submit" variant="secondary" size="lg" class="quick-create__submit">
    {m.dashboard_quick_open_lobby()}
    <ArrowRight aria-hidden="true" />
  </Button>
</form>

<style>
  .quick-create {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-5);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xs);
  }

  .quick-create__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    line-height: var(--text-title-3--line-height);
    letter-spacing: var(--text-title-3--letter-spacing);
  }

  .quick-create__field {
    display: grid;
    gap: var(--space-2);
  }

  .quick-create__label {
    color: var(--color-foreground);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }

  .quick-create__hint {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
    font-variant-numeric: tabular-nums;
  }

  .quick-create :global(.quick-create__modes) {
    display: grid;
    width: 100%;
  }

  @media (pointer: coarse) {
    .quick-create :global(.quick-create__modes) {
      --segment-height: var(--space-11);
    }
  }

  .quick-create :global(.quick-create__submit) {
    width: 100%;
  }
</style>
