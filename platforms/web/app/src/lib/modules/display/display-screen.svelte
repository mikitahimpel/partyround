<script lang="ts">
  import { Option } from "effect";
  import { AsyncResult, Atom } from "effect/reactivity";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    displayPairingAtom,
    sessionConfigAtom,
  } from "@partyround/client-session";
  import {
    browserSurface,
    demoScreenAtom,
    demoStillAt,
    followSwitch,
    gameSwitchAtom,
    hostRemoteAtom,
    pressDisplayHostAtom,
    type HostRemote,
    keepDisplay,
    linksOf,
    makeLiveScreenAtom,
    nowAtom,
    picturesFor,
    statusLooksFor,
    tvLocaleOf,
    type DisplayMode,
  } from "@partyround/client-display";
  import * as m from "$lib/paraglide/messages";
  import { getLocale } from "$lib/paraglide/runtime";
  import DisplayChrome from "./browser/display-chrome.svelte";
  import PhoneNote from "./browser/phone-note.svelte";
  import SelfPair from "./browser/self-pair.svelte";
  import DisplayCanvas from "./kit/display-canvas.svelte";
  import { setPictures } from "./kit/pictures";
  import { setGridPicks } from "./kit/grid-picks";
  import { browserDialogs, gridPicksOf, setHostPress, type PressHost } from "./kit/host-press";
  import { browserStore } from "./display-storage";
  import DisplayView from "./screens/display-view.svelte";

  type Props = {
    origin: string;
    mode: DisplayMode;
    /** Holds this beat of the demo still instead of playing the loop. */
    beat: number | null;
    /** The host's room to pair with on its own, when the host opened this tab from it. */
    pairRoom: string | null;
    /** A room shown by its code alone, read only, with no pairing. */
    watchRoom: string | null;
    onSelfPaired: () => void;
    /** Where the pairing screen's demo link and the demo's way out lead. */
    demoUrl: string;
    liveUrl: string;
  };
  let { origin, mode, beat, pairRoom, watchRoom, onSelfPaired, demoUrl, liveUrl }: Props =
    $props();

  const registry = getAtomRegistry();
  const looks = statusLooksFor(browserSurface, getLocale());
  // The API's address is fixed for the page's life, so the stages read pictures from it once.
  setPictures(picturesFor(registry.get(sessionConfigAtom)));
  const liveScreenAtom = $derived(makeLiveScreenAtom(linksOf(origin), watchRoom));
  const screenAtom = $derived(mode._tag === "Demo" ? demoScreenAtom : liveScreenAtom);
  const playing = $derived(fromAtom(screenAtom, registry));
  // The demo never pairs, so it never reads the pairing the host's remote depends on.
  const noRemoteAtom = Atom.make<HostRemote | null>(null);
  const remote = $derived(
    // A room watched by its code has no host rights on this screen.
    fromAtom(
      mode._tag === "Demo" || beat !== null || watchRoom !== null ? noRemoteAtom : hostRemoteAtom,
      registry,
    ),
  );

  // The host's steps from this display: the bar under the stage and the board's cells.
  const pressOnDisplay = useAtomAction(pressDisplayHostAtom);
  const dialogs = browserDialogs(getLocale());
  const press: PressHost = (hostPress) => {
    const current = remote.current;
    if (current === null || pressOnDisplay.isRunning) return;
    void pressOnDisplay.trigger({ remote: current, press: hostPress, dialogs });
  };
  setHostPress(press);
  setGridPicks(() => gridPicksOf(remote.current, press, getLocale()));
  const clock = fromAtom(nowAtom, registry);
  const ticking = $derived(Option.getOrElse(AsyncResult.value(clock.current), () => Date.now()));

  // A still stops the clock where its beat began, so its timers read the same in every shot.
  const stillAt = Date.now();
  const screen = $derived(beat === null ? playing.current : demoStillAt(beat, stillAt));
  const now = $derived(beat === null ? ticking : stillAt);
  const locale = $derived(tvLocaleOf(screen, getLocale()));
  // A phone held upright gets a page of its own over the TV screen until it asks for the TV
  // layout anyway.
  let showOnPhone = $state(false);
  const pairingCode = $derived(screen._tag === "Pairing" ? screen.code : null);

  // The live display keeps its pairing across reloads and follows the host's Next game.
  $effect(() => {
    if (mode._tag === "Demo") {
      return;
    }
    const stopKeeping = registry.subscribe(
      displayPairingAtom,
      (pairing) => keepDisplay(browserStore, pairing),
      { immediate: true },
    );
    const stopFollowing = registry.subscribe(
      gameSwitchAtom,
      (change) => followSwitch(change, (atom) => registry.refresh(atom)),
      { immediate: true },
    );
    return () => {
      stopKeeping();
      stopFollowing();
    };
  });

  const exitOf = () => {
    if (mode._tag === "Demo") return { href: liveUrl, label: m.display_demo_exit({}, { locale }) };
    if (watchRoom !== null) {
      return { href: liveUrl, label: m.display_room_code_exit({}, { locale }) };
    }
    return undefined;
  };
  const exit = $derived(exitOf());
</script>

{#if !showOnPhone}
  <PhoneNote
    code={pairingCode}
    demoUrl={mode._tag === "Demo" ? null : demoUrl}
    onShow={() => (showOnPhone = true)}
  />
{/if}

{#if mode._tag === "Live" && pairRoom !== null}
  <SelfPair roomCode={pairRoom} onPaired={onSelfPaired} />
{/if}

<DisplayChrome {exit} {locale}>
  <DisplayCanvas>
    <DisplayView
      {screen}
      {now}
      {looks}
      demoUrl={mode._tag === "Demo" ? null : demoUrl}
      {liveUrl}
      {watchRoom}
      remote={remote.current}
    />
  </DisplayCanvas>
</DisplayChrome>
