import { ApiClient } from "./api-client";

// Revoking an app refreshes the list through this key.
export const CONNECTED_APPS_KEY = "connected-apps";

export const connectedAppsAtom = ApiClient.query("connectedApps", "list", {
  reactivityKeys: [CONNECTED_APPS_KEY],
});

export const revokeConnectedAppAtom = ApiClient.mutation("connectedApps", "revoke");
