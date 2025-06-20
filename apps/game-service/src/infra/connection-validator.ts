export const buildValidateConnection =
  ({ commonServerUrl }: { commonServerUrl: string }) =>
  (connectionString: string, sessionToken: string) =>
    fetch(`${commonServerUrl}/rpc/gameSession/byConnectionString`, {
      body: JSON.stringify({
        json: {
          connectionString,
        },
      }),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      },
    });
