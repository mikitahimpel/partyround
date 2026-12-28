import { Effect } from "effect";
import type { Room } from "@partyround/schema";
import { DisplayService } from "@partyround/server-display";

/**
 * Someone connected to a room as a player. When it is the room's creator, under their own
 * account, the TVs linked to that account move to this room. Anyone else counts as a player
 * only, including the creator playing under the guest identity `POST /rooms/:code/join` hands
 * out: a guest is not the account the TVs are linked to.
 */
export const recordHostArrival = (room: Room, userId: string) =>
  userId === room.createdBy
    ? DisplayService.use((displays) => displays.hostOpened(userId, room.code))
    : Effect.void;
