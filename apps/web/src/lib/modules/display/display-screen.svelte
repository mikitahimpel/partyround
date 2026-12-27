<script lang="ts">
  import { Option } from "effect";
  import { AsyncResult } from "effect/reactivity";
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { displayPairingAtom } from "@partyround/client-session";
  import {
    browserSurface,
    demoScreenAtom,
    demoStillAtom,
    followSwitch,
    gameSwitchAtom,
    keepDisplay,
    linksOf,
    makeLiveScreenAtom,
    nowAtom,
    statusLooksFor,
    type DisplayMode,
  } from "@partyround/display-screen";
  import * as m from "$lib/paraglide/messages";
  import DisplayChrome from "./browser/display-chrome.svelte";
  import DisplayCanvas from "./kit/display-canvas.svelte";
  import { browserStore } from "./display-storage";
  import DisplayView from "./screens/display-view.svelte";

  type Props = {
    origin: string;
    mode: DisplayMode;
    /** Holds this beat of the demo still instead of playing the loop. */
    beat: number | null;
    /** Where the pairing screen's demo link and the demo's way out lead. */
    demoUrl: string;
    liveUrl: string;
  };
  let { origin, mode, beat, demoUrl, liveUrl }: Props = $props();

  const registry = getAtomRegistry();
  const looks = statusLooksFor(browserSurface);
  const liveScreenAtom = $derived(makeLiveScreenAtom(linksOf(origin)));
  const demoAtom = $derived(beat === null ? demoScreenAtom : demoStillAtom(beat));
  const screenAtom = $derived(mode._tag === "Demo" ? demoAtom : liveScreenAtom);

  const screen = $derived(fromAtom(screenAtom, registry));
  const clock = fromAtom(nowAtom, registry);
  const now = $derived(Option.getOrElse(AsyncResult.value(clock.current), () => Date.now()));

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

  const exit = $derived(
    mode._tag === "Demo" ? { href: liveUrl, label: m.display_demo_exit() } : undefined,
  );
</script>

<DisplayChrome {exit}>
  <DisplayCanvas>
    <DisplayView
      screen={screen.current}
      {now}
      {looks}
      demoUrl={mode._tag === "Demo" ? null : demoUrl}
    />
  </DisplayCanvas>
</DisplayChrome>
