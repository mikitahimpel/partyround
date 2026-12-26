// Expo inlines `EXPO_PUBLIC_*` variables into the bundle when they are read by their full name.
declare const process: {
  readonly env: {
    readonly EXPO_PUBLIC_PARTYROUND_WEB_URL?: string;
    readonly EXPO_PUBLIC_PARTYROUND_API_URL?: string;
    readonly EXPO_PUBLIC_PARTYROUND_DISPLAY?: string;
  };
};
