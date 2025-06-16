export type GetSessionDeps = {
  baseUrl: string;
};

export const buildGetSession =
  ({ baseUrl }: GetSessionDeps) =>
  (sessionToken: string) =>
    fetch(`${baseUrl}/api/auth/get-session`, {
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
    })
      .then((res) => {
        console.log("res", res);
        return res;
      })
      .then((response) => response.json<{ user: { id: string } }>());
