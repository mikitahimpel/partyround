import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
  PARTYROUND_API_ORIGIN: {
    description: "Origin of the API Worker when the web app proxies to it over HTTP",
    schema: (value: string | undefined) => value,
  },
});
