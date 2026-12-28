/** Where a display sends people: pairing, joining a room and linking a TV, on the web app. */
export interface DisplayLinks {
  readonly pairUrlOf: (code: string) => string;
  readonly joinUrlOf: (roomCode: string) => string;
  /** The page that confirms a TV's link code, for its QR code. */
  readonly linkUrlOf: (code: string) => string;
  /** The short address a TV asks people to type to link it: "partyround.day/tv". */
  readonly linkPage: string;
}

const withoutTrailingSlash = (url: string) => url.replace(/\/+$/, "");

export const linksOf = (webUrl: string): DisplayLinks => {
  const origin = withoutTrailingSlash(webUrl);
  return {
    pairUrlOf: (code) => `${origin}/app/pair?code=${encodeURIComponent(code)}`,
    joinUrlOf: (roomCode) => `${origin}/join/${encodeURIComponent(roomCode)}`,
    linkUrlOf: (code) => `${origin}/app/link-tv?code=${encodeURIComponent(code)}`,
    linkPage: `${origin}/tv`,
  };
};
