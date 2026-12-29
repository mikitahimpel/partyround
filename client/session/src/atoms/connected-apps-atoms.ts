import { ApiClient } from "./api-client";
import { forViewer, keptQuery } from "./query-cache";

// Revoking an app refreshes the list through this key.
export const CONNECTED_APPS_KEY = "connected-apps";

export const connectedAppsAtom = forViewer(
  ApiClient.query("connectedApps", "list", { reactivityKeys: [CONNECTED_APPS_KEY], ...keptQuery }),
);

export const revokeConnectedAppAtom = ApiClient.mutation("connectedApps", "revoke");
