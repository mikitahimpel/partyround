import { RegistryProvider } from "@effect/atom-react";
import { sessionConfigAtom, storedDisplayAtom } from "@partyround/client-session";

import { appConfig } from "./config/app-config.ts";
import { picturesFor, readStoredDisplay } from "@partyround/client-display";
import { PicturesProvider } from "@partyround/tvos-ui";
import { settingsStore } from "./display/settings-store.ts";
import { DisplayScreen } from "./screens/display-screen.tsx";

// Seeded before the pairing loop first reads them, so a restarted TV resumes its room.
const initialValues = [
  [sessionConfigAtom, { apiUrl: appConfig.apiUrl }],
  [storedDisplayAtom, readStoredDisplay(settingsStore)],
] as const;

const resolvePicture = picturesFor({ apiUrl: appConfig.apiUrl });

export function App() {
  return (
    <RegistryProvider initialValues={initialValues}>
      <PicturesProvider resolve={resolvePicture}>
        <DisplayScreen />
      </PicturesProvider>
    </RegistryProvider>
  );
}
