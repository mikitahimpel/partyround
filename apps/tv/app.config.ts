import type { ExpoConfig } from "expo/config";

// Placeholder until the owner picks the real identifier; nothing is signed with it.
const BUNDLE_IDENTIFIER = "app.partyround.tv";
const TVOS_DEPLOYMENT_TARGET = "26.0";

const config: ExpoConfig = {
  name: "PartyRound",
  slug: "partyround-tv",
  version: "0.0.1",
  orientation: "landscape",
  userInterfaceStyle: "dark",
  backgroundColor: "#0f0e0d",
  ios: { bundleIdentifier: BUNDLE_IDENTIFIER },
  plugins: [
    ["@react-native-tvos/config-tv", { isTV: true, tvosDeploymentTarget: TVOS_DEPLOYMENT_TARGET }],
  ],
};

export default config;
