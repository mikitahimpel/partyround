<script lang="ts">
  import type { WhoAmIPackContent } from "@partyround/game-who-am-i";

  type Props = { content: WhoAmIPackContent };

  let { content }: Props = $props();
</script>

<ul class="roles">
  {#each content.roles as role (role.name)}
    <li class="role">
      <span class="role__name">{role.name}</span>
      {#if role.hint}<span class="role__hint">{role.hint}</span>{/if}
    </li>
  {/each}
</ul>

<style>
  .roles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 11rem), 1fr));
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .role {
    display: grid;
    align-content: start;
    gap: var(--space-0_5);
    padding: var(--space-2) var(--space-3);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-nested-radius);
  }

  .role__name {
    font-weight: var(--font-weight-medium);
  }

  .role__hint {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }
</style>
