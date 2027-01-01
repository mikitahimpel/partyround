import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { type DisplayCredentials, leaveDisplayRoomAtom } from "@partyround/client-session";
import { useEffect } from "react";
import { BackHandler, TVEventControl } from "react-native";

import { settingsOpenAtom } from "../settings/settings-atoms.ts";

/**
 * In a room its host chose, Menu steps the TV back to the host's list of rooms, as Menu steps
 * back a level anywhere on tvOS. While settings are open they own Menu, so this stands aside;
 * once they close it takes Menu again (the sheet gives Menu back to tvOS on close, and this
 * effect runs after that cleanup).
 */
export function useBackToRooms(display: DisplayCredentials | null, inHostsRoom: boolean) {
  const leave = useAtomSet(leaveDisplayRoomAtom);
  const settingsOpen = useAtomValue(settingsOpenAtom);
  const active = display !== null && inHostsRoom && !settingsOpen;
  useEffect(() => {
    if (!active || display === null) return;
    TVEventControl.enableTVMenuKey();
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      leave(display);
      return true;
    });
    return () => {
      subscription.remove();
      TVEventControl.disableTVMenuKey();
    };
  }, [active, display, leave]);
}
