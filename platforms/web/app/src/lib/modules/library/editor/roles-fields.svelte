<script lang="ts">
  import { Plus, X } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { Input } from "@partyround/ui/input";
  import { Field } from "@partyround/ui/field";
  import { Textarea } from "@partyround/ui/textarea";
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
  <Field id="roles-theme" label={m.library_roles_theme_label()}>
    {#snippet children(attributes)}
      <Input
        {...attributes}
        value={content.theme ?? ""}
        placeholder={m.library_roles_theme_placeholder()}
        oninput={(event) => setTheme(event.currentTarget.value)}
      />
    {/snippet}
  </Field>

  <ol class="roles__list">
    {#each content.roles as role, index (index)}
      <li class="role">
        <Input
          bind:value={role.name}
          aria-label={m.library_roles_name_label({ number: index + 1 })}
          placeholder={m.library_roles_name_placeholder()}
        />
        <Input
          value={role.hint ?? ""}
          placeholder={m.library_roles_hint_placeholder()}
          oninput={(event) => setHint(role, event.currentTarget.value)}
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label={m.library_remove()}
          disabled={content.roles.length <= 2}
          onclick={() => content.roles.splice(index, 1)}
        >
          <X aria-hidden="true" />
        </Button>
        <div class="role__picture">
          <ImageSlot
            uploadKey="role/{index}"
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

  <div class="roles__bulk">
    <Field id="roles-bulk" label={m.library_roles_bulk_label()}>
      {#snippet children(attributes)}
        <Textarea
          {...attributes}
          rows={3}
          placeholder={m.library_roles_bulk_placeholder()}
          bind:value={bulk}
        />
      {/snippet}
    </Field>
    <Button variant="outline" class="roles__add" disabled={bulk.trim() === ""} onclick={addMany}>
      {m.library_roles_bulk_add()}
    </Button>
  </div>
</div>

<style>
  .roles {
    display: grid;
    gap: var(--form-gap);
  }

  .roles__list {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* Each role is a row of its own: name, hint and remove on one line, its picture under it,
     all starting at the card's padding edge. */
  .role {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
    gap: var(--space-2);
    align-items: center;
    padding-block: var(--space-3);
    border-bottom: 1px solid var(--color-border);
  }

  .role:first-child {
    padding-top: 0;
  }

  .role__picture {
    grid-column: 1 / -1;
  }

  @media (max-width: 639px) {
    .role {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .role :global(input:nth-of-type(2)) {
      grid-column: 1;
    }
  }

  .roles__bulk {
    display: grid;
    gap: var(--field-gap);
  }

  .roles :global(.roles__add) {
    justify-self: start;
  }
</style>
