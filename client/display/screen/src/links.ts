/** Where a display sends people: the pairing page and a room's join page on the web app. */
export interface DisplayLinks {
  readonly pairUrlOf: (code: string) => string;
  readonly joinUrlOf: (roomCode: string) => string;
}

const withoutTrailingSlash = (url: string) => url.replace(/\/+$/, "");

export const linksOf = (webUrl: string): DisplayLinks => {
  const origin = withoutTrailingSlash(webUrl);
  return {
    pairUrlOf: (code) => `${origin}/app/pair?code=${encodeURIComponent(code)}`,
    joinUrlOf: (roomCode) => `${origin}/join/${encodeURIComponent(roomCode)}`,
  };
};
