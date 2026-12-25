import { playerColors } from "@partyround/design-tokens";

const HASH_SHIFT = 5;

function hashName(name: string): number {
  let hash = 0;
  for (const character of name) {
    hash = (hash << HASH_SHIFT) - hash + character.charCodeAt(0);
    hash |= 0;
  }
  return Math.abs(hash);
}

/** The seat colour a name always gets, as a CSS variable from the design tokens. */
export function playerColor(name: string): string {
  const seat = (hashName(name) % playerColors.length) + 1;
  return `var(--color-player-${seat})`;
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}
