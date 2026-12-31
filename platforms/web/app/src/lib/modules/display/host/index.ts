// The host's side of the TV, without the big screen itself: pages that render on the server
// (the lobby, its /dev previews) import this, since the screen's services need a document.
export { default as PairDisplayDialog } from "./pair-display-dialog.svelte";
export { default as PairRoomPicker } from "./pair-room-picker.svelte";
export { normalizePairingCode, validPairingCode } from "./pairing-code";
export { default as LinkTvPanel } from "./link-tv-panel.svelte";
export { linkOutcomeOf, type LinkOutcome } from "./link-outcome";
export { default as PairCodeEntry } from "./pair-code-entry.svelte";
