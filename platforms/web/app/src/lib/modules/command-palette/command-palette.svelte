<script lang="ts">
  import { goto } from "$app/navigation";
  import DoorOpen from "@lucide/svelte/icons/door-open";
  import { Badge } from "@partyround/ui/badge";
  import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
  } from "@partyround/ui/command";
  import { currentPlatform, isModShortcut } from "@partyround/ui/kbd";
  import { fromAtom } from "@partyround/atom-svelte";
  import { credentialsAtom } from "@partyround/client-session";
  import { isGuest } from "$lib/core";
  import * as m from "$lib/paraglide/messages";
  import { PaletteAction, paletteSections, type PaletteCommand } from "./commands";
  import { isCompleteRoomCode, PaletteEvent, PaletteState } from "./palette-machine";
  import PaletteFooterHint from "./palette-footer-hint.svelte";
  import { openJoinDialog } from "./join-dialog.svelte";
  import JoinRoomDialog from "./join-room-dialog.svelte";
  import { getPaletteController } from "./palette-controller.svelte";
  import { getThemeStore, ThemeEvent, type ThemePreference } from "$lib/modules/theme";

  const PALETTE_KEY = "k";

  const controller = getPaletteController();
  const themeStore = getThemeStore();
  const paletteState = $derived(controller.state());

  const isOpen = $derived(!PaletteState.$is("Closed")(paletteState));
  const query = $derived(PaletteState.$is("Browsing")(paletteState) ? paletteState.query : "");
  const code = $derived(PaletteState.$is("JoiningRoom")(paletteState) ? paletteState.code : "");
  const credentials = fromAtom(credentialsAtom);
  const sections = $derived(paletteSections({ guest: isGuest(credentials.current) }));

  function dispatch(event: PaletteEvent) {
    controller.dispatch(event);
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    if (!isModShortcut(event, PALETTE_KEY, currentPlatform())) {
      return;
    }
    event.preventDefault();
    dispatch(PaletteEvent.Toggled());
  }

  function handleOpenChange(open: boolean) {
    if (!open) {
      dispatch(PaletteEvent.Dismissed());
    }
  }

  function handleEscape(event: KeyboardEvent) {
    if (PaletteState.$is("JoiningRoom")(paletteState)) {
      event.preventDefault();
      dispatch(PaletteEvent.BackRequested());
    }
  }

  function handleCodeKeydown(event: KeyboardEvent) {
    if (event.key === "Backspace" && code === "") {
      dispatch(PaletteEvent.BackRequested());
    }
  }

  function navigate(href: string) {
    dispatch(PaletteEvent.Dismissed());
    void goto(href);
  }

  function chooseTheme(preference: ThemePreference) {
    dispatch(PaletteEvent.Dismissed());
    themeStore.dispatch(ThemeEvent.Chosen({ preference }));
  }

  function run(command: PaletteCommand) {
    PaletteAction.$match(command.action, {
      Navigate: ({ href }) => navigate(href),
      StartJoining: () => {
        dispatch(PaletteEvent.Dismissed());
        openJoinDialog();
      },
      ChooseTheme: ({ preference }) => chooseTheme(preference),
    });
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<CommandDialog
  open={isOpen}
  label={m.command_palette_label()}
  shouldFilter={!PaletteState.$is("JoiningRoom")(paletteState)}
  onOpenChange={handleOpenChange}
  onEscapeKeydown={handleEscape}
>
  {#if PaletteState.$is("JoiningRoom")(paletteState)}
    <CommandInput
      value={code}
      placeholder={m.command_palette_code_placeholder()}
      autofocus
      autocomplete="off"
      spellcheck={false}
      oninput={(event) => dispatch(PaletteEvent.CodeChanged({ code: event.currentTarget.value }))}
      onkeydown={handleCodeKeydown}
    >
      {#snippet leading()}
        <Badge>{m.command_palette_join_room()}</Badge>
      {/snippet}
    </CommandInput>
    <CommandList label={m.command_palette_results()}>
      {#if isCompleteRoomCode(code)}
        <CommandItem value="join-{code}" onSelect={() => navigate(`/join/${code}`)}>
          {#snippet icon()}<DoorOpen />{/snippet}
          {m.command_palette_join_code({ code })}
        </CommandItem>
      {:else}
        <p class="code-hint">{m.command_palette_code_incomplete()}</p>
      {/if}
    </CommandList>
  {:else}
    <CommandInput
      value={query}
      placeholder={m.command_palette_placeholder()}
      oninput={(event) => dispatch(PaletteEvent.QueryChanged({ query: event.currentTarget.value }))}
    />
    <CommandList label={m.command_palette_results()}>
      <CommandEmpty>{m.command_palette_empty()}</CommandEmpty>
      {#each sections as section (section.heading)}
        <CommandGroup heading={section.heading}>
          {#each section.commands as command (command.id)}
            <CommandItem
              value={command.id}
              keywords={[command.label, ...command.keywords]}
              onSelect={() => run(command)}
            >
              {#snippet icon()}<command.icon />{/snippet}
              {command.label}
            </CommandItem>
          {/each}
        </CommandGroup>
      {/each}
    </CommandList>
  {/if}
  {#snippet footer()}
    <PaletteFooterHint keys={["enter"]} label={m.command_palette_open()} />
    <PaletteFooterHint keys={["escape"]} label={m.command_palette_back()} />
  {/snippet}
</CommandDialog>

<JoinRoomDialog />

<style>
  /* Help for the field above it: under it, on its left edge (the list pads by 8px), quieter. */
  .code-hint {
    margin: 0;
    padding: var(--space-1) var(--space-2) var(--space-4);
    color: var(--color-foreground-subtle);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }
</style>
