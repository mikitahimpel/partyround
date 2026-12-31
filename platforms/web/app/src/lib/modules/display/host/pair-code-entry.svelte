<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { Alert } from "@partyround/ui/alert";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { Input } from "@partyround/ui/input";
  import { Section } from "@partyround/ui/section";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import * as m from "$lib/paraglide/messages";
  import { normalizePairingCode, validPairingCode } from "./pairing-code";

  /** What the link carried, when it carried something that isn't a valid code. */
  let { given = "" }: { given?: string } = $props();

  let typed = $state("");
  const typedCode = $derived(validPairingCode(typed));

  function useCode(event: SubmitEvent) {
    event.preventDefault();
    if (typedCode === null) return;
    const url = new URL(page.url.href);
    url.searchParams.set("code", typedCode);
    void goto(url);
  }
</script>

<!-- Opened without the screen's code (or with a broken one): where to find it, and a field
     to type it, rather than a dead end. -->
<AppPage>
  <AppPageHeader title={m.display_pair_title()} subtitle={m.display_pair_where()} />
  {#if given !== ""}
    <Alert variant="error">{m.display_pair_invalid()}</Alert>
  {/if}
  <form id="pair-code-form" onsubmit={useCode}>
    <Section footer={continueStep}>
      <Field id="pair-code" label={m.display_pair_code_label()}>
        {#snippet children(attributes)}
          <Input
            {...attributes}
            class="pair-code__input"
            value={typed}
            oninput={(event) => (typed = normalizePairingCode(event.currentTarget.value))}
            autocomplete="off"
            autocapitalize="characters"
            spellcheck={false}
            maxlength={8}
            placeholder="ABC234"
          />
        {/snippet}
      </Field>
    </Section>
  </form>
</AppPage>

{#snippet continueStep()}
  <Button type="submit" disabled={typedCode === null}>{m.display_pair_continue()}</Button>
{/snippet}

<style>
  form :global(.pair-code__input) {
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: var(--text-title-2);
  }
</style>
