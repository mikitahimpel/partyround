import { RegistryProvider } from "@effect/atom-react";
import { sessionConfigAtom, storedDisplayAtom } from "@partyround/client-session";

import { appConfig } from "./config/app-config.ts";
import { readStoredDisplay } from "./display/display-storage.ts";
import { settingsStore } from "./display/settings-store.ts";
import { DisplayScreen } from "./screens/display-screen.tsx";

// Seeded before the pairing loop first reads them, so a restarted TV resumes its room.
const initialValues = [
  [sessionConfigAtom, { apiUrl: appConfig.apiUrl }],
  [storedDisplayAtom, readStoredDisplay(settingsStore)],
] as const;

export function App() {
  return (
    <RegistryProvider initialValues={initialValues}>
      <DisplayScreen />
    </RegistryProvider>
  );
}
