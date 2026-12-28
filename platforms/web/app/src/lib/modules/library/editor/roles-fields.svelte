<script lang="ts">
  import { Plus, X } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Label } from "@partyround/ui/label";
  import * as m from "$lib/paraglide/messages";
  import type { ImageRef } from "@partyround/schema";
  import ImageSlot from "./image-slot.svelte";
  import { parseWords } from "./quiz-question";

  type Role = { name: string; hint?: string; image?: ImageRef };
  type Props = { content: { theme?: string; roles: Array<Role> } };

  let { content = $bindable() }: Props = $props();

  let bulk = $state("");

  function addMany() {
    const named = content.roles.filter((role) => role.name.trim().length > 0);
    content.roles = [...named, ...parseWords(bulk).map((name) => ({ name }))];
    bulk = "";
  }

  function setHint(role: Role, value: string) {
    if (value.trim().length === 0) delete role.hint;
    else role.hint = value;
  }

  function setImage(role: Role, image: ImageRef | undefined) {
    if (image === undefined) delete role.image;
    else role.image = image;
  }

  function setTheme(value: string) {
    if (value.trim().length === 0) delete content.theme;
    else content.theme = value;
  }
</script>

<div class="roles">
  <div class="roles__field">
    <Label for="roles-theme">{m.library_roles_theme_label()}</Label>
    <Input
      id="roles-theme"
      value={content.theme ?? ""}
      placeholder={m.library_roles_theme_placeholder()}
      oninput={(event) => setTheme(event.currentTarget.value)}
    />
  </div>

  <ol class="roles__list">
    {#each content.roles as role, index (index)}
      <li class="role">
        <span class="role__number">{index + 1}</span>
        <Input bind:value={role.name} placeholder={m.library_roles_name_placeholder()} />
        <Input
          value={role.hint ?? ""}
          placeholder={m.library_roles_hint_placeholder()}
          oninput={(event) => setHint(role, event.currentTarget.value)}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={m.library_remove()}
          disabled={content.roles.length <= 2}
          onclick={() => content.roles.splice(index, 1)}
        >
          <X aria-hidden="true" />
        </Button>
        <div class="role__picture">
          <ImageSlot
            slot="role/{index}"
            image={role.image}
            prompt={role.name}
            size="compact"
            onChange={(image) => setImage(role, image)}
          />
        </div>
      </li>
    {/each}
  </ol>

  <Button variant="secondary" class="roles__add" onclick={() => content.roles.push({ name: "" })}>
    <Plus aria-hidden="true" />
    {m.library_roles_add()}
  </Button>

  <div class="roles__field">
    <Label for="roles-bulk">{m.library_roles_bulk_label()}</Label>
    <textarea
      id="roles-bulk"
      class="roles__bulk"
      rows="3"
      placeholder={m.library_roles_bulk_placeholder()}
      bind:value={bulk}
    ></textarea>
    <Button variant="outline" size="sm" class="roles__add" disabled={bulk.trim() === ""} onclick={addMany}>
      {m.library_roles_bulk_add()}
    </Button>
  </div>
</div>

<style>
  .roles,
  .roles__field {
    display: grid;
    gap: var(--space-3);
  }

  .roles__field {
    gap: var(--space-2);
  }

  .roles__list {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .role {
    display: grid;
    grid-template-columns: var(--space-6) minmax(0, 1fr) minmax(0, 1fr) auto;
    gap: var(--space-2);
    align-items: center;
  }

  .role__picture {
    grid-column: 2 / -1;
  }

  @media (max-width: 639px) {
    .role {
      grid-template-columns: var(--space-6) minmax(0, 1fr) auto;
    }

    .role :global(input:nth-of-type(2)) {
      grid-column: 2;
    }
  }

  .role__number {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .roles__bulk {
    width: 100%;
    padding: var(--space-2) var(--space-3);
    color: var(--color-foreground);
    font: inherit;
    background: var(--color-background);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    resize: vertical;
  }

  .roles :global(.roles__add) {
    justify-self: start;
  }
</style>
