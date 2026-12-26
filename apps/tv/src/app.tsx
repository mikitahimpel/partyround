import { RegistryProvider } from "@effect/atom-react";

import { DisplayScreen } from "./screens/display-screen.tsx";

export function App() {
  return (
    <RegistryProvider>
      <DisplayScreen />
    </RegistryProvider>
  );
}
