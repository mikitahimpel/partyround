/** "https://partyround.app/join/ABCD" → "partyround.app", for captions read from the sofa. */
export const hostOf = (url: string): string => url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
