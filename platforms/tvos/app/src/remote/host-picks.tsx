import { HostPress, type HostRemote } from "@partyround/client-display";
import { type GridPicks, GridPicksContext } from "@partyround/tvos-ui";
import { type ReactNode, useMemo } from "react";

import { useTvLocale } from "../i18n/use-tv-copy.ts";
import { useHostPress } from "./host-remote.tsx";

type HostPicksProps = { readonly remote: HostRemote; readonly children: ReactNode };

function Picks({ remote, children }: HostPicksProps) {
  const locale = useTvLocale();
  const press = useHostPress(remote);
  const picks = useMemo((): GridPicks => {
    const { actions, picks: cells } = remote.controls;
    const hasPrimary = actions.some((control) => control.emphasis === "primary");
    const byKey = new Map(cells.map((pick, index) => [pick.key, { pick, index }]));
    return (key) => {
      const found = byKey.get(key);
      if (found === undefined) return null;
      return {
        label: found.pick.label[locale],
        // Without a primary step on the bar, focus starts on the board's first open cell.
        preferred: !hasPrimary && found.index === 0,
        onPick: () => press(HostPress.Send({ step: found.pick.step })),
      };
    };
  }, [locale, press, remote.controls]);
  return <GridPicksContext value={picks}>{children}</GridPicksContext>;
}

/** Makes the board's open cells pickable from the remote on a TV linked to the host. */
export function HostPicks({
  remote,
  children,
}: {
  readonly remote: HostRemote | null;
  readonly children: ReactNode;
}) {
  if (remote === null || remote.controls.picks.length === 0) return children;
  return <Picks remote={remote}>{children}</Picks>;
}
