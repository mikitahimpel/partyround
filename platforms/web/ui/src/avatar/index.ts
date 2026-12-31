import Root from "./avatar.svelte";
import Image from "./avatar-image.svelte";
import Fallback from "./avatar-fallback.svelte";
import PlayerAvatar from "./player-avatar.svelte";

export { initials, playerColor } from "./player-color.ts";
export { providePlayerSeats, seatColors } from "./player-seats.ts";

export {
  Root,
  Image,
  Fallback,
  PlayerAvatar,
  //
  Root as Avatar,
  Image as AvatarImage,
  Fallback as AvatarFallback,
};
