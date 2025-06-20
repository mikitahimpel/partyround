export const buildGetSession =
  ({ commonServerUrl }: {
    commonServerUrl: string;
  }) =>
  (sessionToken: string) =>
    fetch(`${commonServerUrl}/api/auth/get-session`, {
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
    }).then((response) => response.json<{ user: { id: string } }>());
