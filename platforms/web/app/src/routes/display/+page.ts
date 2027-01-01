import { DisplayMode } from "@partyround/client-display";
import type { PageLoad } from "./$types";

// `?demo=1` plays the built-in demo loop instead of pairing with a room.
const DEMO_PARAM = "demo";
// `?pair=ROOM` pairs this tab with the host's room on its own (the host opened it from there).
const PAIR_PARAM = "pair";
// `&beat=7` holds one beat of the demo still, for screenshots and design reviews.
const BEAT_PARAM = "beat";
// `?room=ABCD` shows a room by its code, read only, without pairing this screen.
const ROOM_PARAM = "room";
// Room codes are letters and digits; anything else the pairing screen's field let through goes.
const ROOM_CODE_PATTERN = /[^A-Z0-9]/g;

const roomOf = (url: URL): string | null => {
  const code = (url.searchParams.get(ROOM_PARAM) ?? "")
    .toUpperCase()
    .replace(ROOM_CODE_PATTERN, "");
  return code === "" ? null : code;
};

const beatOf = (url: URL): number | null => {
  const beat = Number.parseInt(url.searchParams.get(BEAT_PARAM) ?? "", 10);
  return Number.isNaN(beat) ? null : beat;
};

// The display reads its pairing from localStorage and holds a socket open: nothing to render on
// the server.
export const ssr = false;

export const load: PageLoad = ({ url }) => {
  const demo = url.searchParams.get(DEMO_PARAM) === "1";
  return {
    mode: demo ? DisplayMode.Demo() : DisplayMode.Live(),
    beat: demo ? beatOf(url) : null,
    pairRoom: demo ? null : url.searchParams.get(PAIR_PARAM),
    watchRoom: demo ? null : roomOf(url),
    demoUrl: `${url.pathname}?${DEMO_PARAM}=1`,
    liveUrl: url.pathname,
  };
};
