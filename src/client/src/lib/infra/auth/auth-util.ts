export const extractSessionToken = (response: Response) =>
  response.headers.get("set-auth-token");
