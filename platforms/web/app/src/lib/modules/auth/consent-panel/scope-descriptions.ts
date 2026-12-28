import {
  LIBRARY_READ_SCOPE,
  LIBRARY_WRITE_SCOPE,
  OFFLINE_ACCESS_SCOPE,
} from "@partyround/protocol-auth";
import * as m from "$lib/paraglide/messages";

export interface ScopeDescription {
  readonly scope: string;
  readonly label: string;
}

const LABELS: Record<string, () => string> = {
  [LIBRARY_READ_SCOPE]: m.oauth_scope_library_read,
  [LIBRARY_WRITE_SCOPE]: m.oauth_scope_library_write,
  [OFFLINE_ACCESS_SCOPE]: m.oauth_scope_offline_access,
};

/** What each requested scope lets the app do, in the user's words; unknown scopes are skipped. */
export const scopeDescriptionsOf = (scopes: ReadonlyArray<string>): Array<ScopeDescription> =>
  scopes.flatMap((scope) => {
    const label = LABELS[scope];
    return label ? [{ scope, label: label() }] : [];
  });
