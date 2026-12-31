import type { SceneLamp } from "./cards/scene-card.svelte";

/** The home hero's picture, an isometric game room, at its own size in pixels. */
export const heroRoom = {
  src: "/images/props/game-room-hero.png",
  webpSrc: "/images/props/game-room-hero.webp",
  width: 970,
  height: 904,
} as const;

/** The room's lamps, measured on the picture: the three pendants over the sofa, the two wall
    sconces, and the lamp behind the curtain with the two on the side tables. */
export const heroRoomLamps: readonly SceneLamp[] = [
  { x: 44.5, y: 9.7, radius: 2.3, beat: 0 },
  { x: 49.7, y: 8.8, radius: 2.3, beat: 0 },
  { x: 55.5, y: 10.0, radius: 2.3, beat: 0 },
  { x: 14.4, y: 26.5, radius: 2.9, beat: 1 },
  { x: 86.6, y: 26.5, radius: 2.9, beat: 1 },
  { x: 29.9, y: 17.4, radius: 2.3, beat: 2 },
  { x: 26.3, y: 38.2, radius: 2.3, beat: 2 },
  { x: 73.4, y: 37.8, radius: 2.6, beat: 2 },
];
