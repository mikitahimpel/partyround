export function extractSessionToken(url: string) {
  const sessionToken = url?.split("?sessionToken=")[1];
  if (!sessionToken) {
    throw new Error("No session token found");
  }

  return sessionToken;
}

export function extractConnectionString(pathname: string) {
  const gameId = pathname.split("/")[2];
  if (!gameId) {
    throw new Error("No game id found");
  }
  return gameId;
}

export function extractUserIdFromUrl(url: string) {
  const urlObj = new URL(url);
  const userId = urlObj.searchParams.get("userId");
  if (!userId) {
    throw new Error("No user id found");
  }
  return userId;
}

export function insertUserId(url: URL, userId: string) {
  url.searchParams.set("userId", userId);
}
