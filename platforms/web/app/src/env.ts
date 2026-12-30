import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
  PARTYROUND_API_ORIGIN: {
    description: "Origin of the API Worker when the web app proxies to it over HTTP",
    schema: (value: string | undefined) => value,
  },
  GOOGLE_SIGN_IN: {
    description: '"on" when the API Worker has a Google OAuth client, so the login pages offer it',
    schema: (value: string | undefined) => value,
  },
  ACCOUNT_EMAIL: {
    description: '"on" when the API Worker sends mail, so the login page offers a password reset',
    schema: (value: string | undefined) => value,
  },
  IMAGE_GENERATION: {
    description: '"on" when the API Worker can draw pictures (it has a Google AI key)',
    schema: (value: string | undefined) => value,
  },
});
