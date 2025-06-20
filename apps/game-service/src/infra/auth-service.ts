export type GetSessionDeps = {
  commonServerUrl: string;
};

export const buildGetSession =
  ({ commonServerUrl }: GetSessionDeps) =>
  (sessionToken: string) =>
    fetch(`${commonServerUrl}/api/auth/get-session`, {
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
    }).then((response) => response.json<{ user: { id: string } }>());
