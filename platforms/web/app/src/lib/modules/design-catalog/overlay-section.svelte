<script lang="ts">
  import Copy from "@lucide/svelte/icons/copy";
  import LogOut from "@lucide/svelte/icons/log-out";
  import UserPlus from "@lucide/svelte/icons/user-plus";
  import { Button } from "@partyround/ui/button";
  import * as Dialog from "@partyround/ui/dialog";
  import { Kbd } from "@partyround/ui/kbd";
  import * as Menu from "@partyround/ui/menu";
  import { toast } from "@partyround/ui/toast";
  import CatalogSection from "./catalog-section.svelte";
  import Specimen from "./specimen.svelte";

  let dialogOpen = $state(false);

  function showToast() {
    toast.success("Invite link copied", { description: "Share it with your friends." });
  }
</script>

<CatalogSection
  title="Overlays"
  description="Menus grow from their trigger, dialogs from the centre; toasts keep Sonner's motion."
>
  <Specimen label="Menu">
    <Menu.Root>
      <Menu.Trigger>
        {#snippet child({ props })}
          <Button {...props} variant="secondary">Room actions</Button>
        {/snippet}
      </Menu.Trigger>
      <Menu.Content align="start">
        <Menu.Label>Friday night</Menu.Label>
        <Menu.Item><UserPlus />Invite players<Menu.Shortcut keys={["mod", "i"]} /></Menu.Item>
        <Menu.Item><Copy />Copy code<Menu.Shortcut keys={["mod", "c"]} /></Menu.Item>
        <Menu.Separator />
        <Menu.Item variant="destructive"><LogOut />Leave room</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  </Specimen>
  <Specimen label="Dialog">
    <Dialog.Root bind:open={dialogOpen}>
      <Dialog.Trigger>
        {#snippet child({ props })}
          <Button {...props} variant="secondary">End round</Button>
        {/snippet}
      </Dialog.Trigger>
      <Dialog.Content size="sm" closeLabel="Close">
        <Dialog.Header>
          <Dialog.Title>End this round?</Dialog.Title>
          <Dialog.Description>Scores so far are kept. Players return to the lobby.</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          <Button variant="ghost" onclick={() => (dialogOpen = false)}>Cancel</Button>
          <Button variant="destructive" onclick={() => (dialogOpen = false)}>End round</Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  </Specimen>
  <Specimen label="Toast">
    <Button variant="secondary" onclick={showToast}>Show toast</Button>
  </Specimen>
  <Specimen label="Command palette">
    <span class="hint">Press <Kbd keys={["mod", "k"]} /> anywhere in the app.</span>
  </Specimen>
</CatalogSection>

<style>
  .hint {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
  }
</style>
