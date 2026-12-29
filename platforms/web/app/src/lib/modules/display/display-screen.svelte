<script lang="ts">
  import { Cause, Exit, Option, Predicate } from "effect";
  import { AsyncResult, Atom } from "effect/reactivity";
  import { fromAtom, getAtomRegistry, useAtomAction } from "@partyround/atom-svelte";
  import {
    displayPairingAtom,
    sessionConfigAtom,
    steerRoomAtom,
  } from "@partyround/client-session";
  import {
    browserSurface,
    demoScreenAtom,
    demoStillAt,
    followSwitch,
    gameSwitchAtom,
    hostRemoteAtom,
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
  import SelfPair from "./browser/self-pair.svelte";
  import DisplayCanvas from "./kit/display-canvas.svelte";
  import { setPictures } from "./kit/pictures";
  import { setGridPicks } from "./kit/grid-picks";
  import { gridPicksOf, makeHostPress, setHostPress, type SendStep } from "./kit/host-press";
  import { browserStore } from "./display-storage";
  import DisplayView from "./screens/display-view.svelte";

  type Props = {
    origin: string;
    mode: DisplayMode;
    /** Holds this beat of the demo still instead of playing the loop. */
    beat: number | null;
    /** The host's room to pair with on its own, when the host opened this tab from it. */
    pairRoom: string | null;
    onSelfPaired: () => void;
    /** Where the pairing screen's demo link and the demo's way out lead. */
    demoUrl: string;
    liveUrl: string;
  };
  let { origin, mode, beat, pairRoom, onSelfPaired, demoUrl, liveUrl }: Props = $props();

  const registry = getAtomRegistry();
  const looks = statusLooksFor(browserSurface, getLocale());
  // The API's address is fixed for the page's life, so the stages read pictures from it once.
  setPictures(picturesFor(registry.get(sessionConfigAtom)));
  const liveScreenAtom = $derived(makeLiveScreenAtom(linksOf(origin)));
  const screenAtom = $derived(mode._tag === "Demo" ? demoScreenAtom : liveScreenAtom);
  const playing = $derived(fromAtom(screenAtom, registry));
  // The demo never pairs, so it never reads the pairing the host's remote depends on.
  const noRemoteAtom = Atom.make<HostRemote | null>(null);
  const remote = $derived(
    fromAtom(mode._tag === "Demo" || beat !== null ? noRemoteAtom : hostRemoteAtom, registry),
  );

  // The host's steps from this display: the bar under the stage and the board's cells.
  const steer = useAtomAction(steerRoomAtom);
  const refusalOf = (cause: Cause.Cause<unknown>): string => {
    const error = Cause.squash(cause);
    if (!Predicate.hasProperty(error, "message")) return "";
    return Predicate.isString(error.message) ? error.message : "";
  };
  const send: SendStep = async (step) => {
    const current = remote.current;
    if (current === null || steer.isRunning) return null;
    const exit = await steer.trigger({
      display: current.display,
      roomCode: current.roomCode,
      step,
    });
    return Exit.isSuccess(exit) ? null : refusalOf(exit.cause);
  };
  const press = makeHostPress(send, getLocale());
  setHostPress(press);
  setGridPicks(() => gridPicksOf(remote.current, press, getLocale()));
  const clock = fromAtom(nowAtom, registry);
  const ticking = $derived(Option.getOrElse(AsyncResult.value(clock.current), () => Date.now()));

  // A still stops the clock where its beat began, so its timers read the same in every shot.
  const stillAt = Date.now();
  const screen = $derived(beat === null ? playing.current : demoStillAt(beat, stillAt));
  const now = $derived(beat === null ? ticking : stillAt);
  const locale = $derived(tvLocaleOf(screen, getLocale()));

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
      remote={remote.current}
    />
  </DisplayCanvas>
</DisplayChrome>
