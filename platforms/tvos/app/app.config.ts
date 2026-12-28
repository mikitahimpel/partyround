import type { ExpoConfig } from "expo/config";

const BUNDLE_IDENTIFIER = "app.partyround.tv";
const APPLE_TEAM_ID = "2666YPBJTB";
const MARKETING_VERSION = "1.0.0";
const TVOS_DEPLOYMENT_TARGET = "26.0";
// A local prebuild has no release number; App Store Connect only sees the release script's.
const LOCAL_BUILD_NUMBER = "1";
// CFBundleVersion: up to three period-separated integers. The release script passes one.
const BUILD_NUMBER_PATTERN = /^\d+(\.\d+){0,2}$/;

// Relative to this folder, where expo prebuild runs and config-tv copies the files from.
const STORE_IMAGES = "../release/store/images";

// This file runs in Node at prebuild; src/config/expo-env.d.ts narrows `process.env` to the
// variables the bundle may read.
const configEnv: Readonly<Record<string, string | undefined>> = process.env;

const buildNumberOf = (value: string | undefined): string => {
  const buildNumber = value === undefined || value === "" ? LOCAL_BUILD_NUMBER : value;
  if (!BUILD_NUMBER_PATTERN.test(buildNumber)) {
    throw new Error(`PARTYROUND_TV_BUILD_NUMBER is not a build number: "${buildNumber}"`);
  }
  return buildNumber;
};

const iconLayersAt = (size: string) => ({
  front: `${STORE_IMAGES}/icon-front-${size}.png`,
  middle: `${STORE_IMAGES}/icon-middle-${size}.png`,
  back: `${STORE_IMAGES}/icon-back-${size}.png`,
});

// Built by ../release/store/build-store-assets.sh; config-tv writes them into the asset catalog.
const appleTVImages = {
  iconSmallLayers: iconLayersAt("400x240"),
  iconSmall2xLayers: iconLayersAt("800x480"),
  iconLayers: iconLayersAt("1280x768"),
  topShelf: `${STORE_IMAGES}/top-shelf-1920x720.png`,
  topShelf2x: `${STORE_IMAGES}/top-shelf-3840x1440.png`,
  topShelfWide: `${STORE_IMAGES}/top-shelf-wide-2320x720.png`,
  topShelfWide2x: `${STORE_IMAGES}/top-shelf-wide-4640x1440.png`,
};

const config: ExpoConfig = {
  name: "PartyRound",
  slug: "partyround-tv",
  version: MARKETING_VERSION,
  orientation: "landscape",
  userInterfaceStyle: "dark",
  backgroundColor: "#0f0e0d",
  ios: {
    bundleIdentifier: BUNDLE_IDENTIFIER,
    buildNumber: buildNumberOf(configEnv.PARTYROUND_TV_BUILD_NUMBER),
    appleTeamId: APPLE_TEAM_ID,
    config: { usesNonExemptEncryption: false },
  },
  plugins: [
    [
      "@react-native-tvos/config-tv",
      { isTV: true, tvosDeploymentTarget: TVOS_DEPLOYMENT_TARGET, appleTVImages },
    ],
  ],
};

export default config;
