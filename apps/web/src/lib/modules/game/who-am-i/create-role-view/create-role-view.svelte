<script lang="ts">
  import { RefreshCw } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
  import ActionCard from "../action-card.svelte";
  import RoleField from "../role-field.svelte";
  import RoleSuggestions from "../role-suggestions/role-suggestions.svelte";

  type Props = {
    isSending: boolean;
    suggestions: ReadonlyArray<string>;
    suggestionsLoading?: boolean;
    onMoreIdeas?: () => void;
    onWrite: (name: string) => void;
  };

  let {
    isSending,
    suggestions,
    suggestionsLoading = false,
    onMoreIdeas,
    onWrite,
  }: Props = $props();

  let roleName = $state("");
</script>

<ActionCard>
  <RoleField
    id="who-am-i-role"
    label={m.game_whoami_role_input_label()}
    placeholder={m.game_whoami_create_name_placeholder()}
    submitLabel={m.game_whoami_role_submit()}
    sendingLabel={m.game_whoami_role_sending()}
    {isSending}
    bind:value={roleName}
    onSubmit={onWrite}
  />

  <div class="create-role__ideas">
    <div class="create-role__ideas-head">
      <span class="create-role__ideas-label">{m.game_whoami_suggest_label()}</span>
      {#if onMoreIdeas}
        <Button
          variant="ghost"
          size="sm"
          onclick={onMoreIdeas}
          disabled={suggestionsLoading}
          aria-busy={suggestionsLoading}
        >
          <RefreshCw aria-hidden="true" />
          {m.game_whoami_suggest_more()}
        </Button>
      {/if}
    </div>
    <RoleSuggestions
      {suggestions}
      selected={roleName.trim()}
      loading={suggestionsLoading}
      onSelect={(name) => (roleName = name)}
    />
  </div>
</ActionCard>

<style>
  .create-role__ideas {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border);
  }

  .create-role__ideas-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    min-height: var(--space-7);
  }

  .create-role__ideas-label {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-callout--line-height);
  }
</style>
