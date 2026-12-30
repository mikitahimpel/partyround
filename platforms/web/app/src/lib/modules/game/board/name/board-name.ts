import { BID_NAME, BOARD_NAME, GIFT_NAME } from "@partyround/game-board";
import { getLocale } from "$lib/paraglide/runtime";

// The game's names come from the game package, so a rename there reaches every page.
export const boardName = () => BOARD_NAME[getLocale()];
export const giftName = () => GIFT_NAME[getLocale()];
export const bidName = () => BID_NAME[getLocale()];
