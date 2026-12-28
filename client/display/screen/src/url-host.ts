/** "https://party.example/join/ABCD" → "party.example", for captions read from the sofa. */
export const hostOf = (url: string): string => url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
