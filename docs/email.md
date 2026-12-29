# Account email

PartyRound sends two messages: the address confirmation after sign-up (and on request from
Account) and the password reset link. Both are in the language of the page that asked for them
(`PARAGLIDE_LOCALE`, then a `/ru/` page, then `Accept-Language`). The templates are in
`server/auth/src/account/account-email.ts`.

## How it is sent

Cloudflare Email Sending, through a `send_email` binding named `EMAIL` on the API Worker
(`platforms/cloudflare/worker/src/lib/platform/email/mailer.ts`).

- The Worker already runs on Cloudflare, so the binding needs no API key: nothing to store,
  rotate or leak, and no second vendor for one feature.
- SPF, DKIM and the return path are set on the zone by Cloudflare when the sending subdomain is
  onboarded, because `partyround.day` uses Cloudflare DNS.
- `alchemy dev` replaces the binding with a simulator that writes every message to
  `.alchemy/local/email/*.eml` and delivers nothing, so local runs can open the links without
  real mail.

A failed send is logged ("Account email was not sent") and does not fail the request: a
sign-up still succeeds, and a reset request answers the same way whether or not the address
exists.

## Settings

| Name                    | Where                    | What                                                    |
| ----------------------- | ------------------------ | ------------------------------------------------------- |
| `EMAIL_FROM`            | `.env`, production env   | The sender address. Without it no mail goes out.        |
| `EMAIL_SENDING_ZONE_ID` | production env           | The zone whose subdomain the stack onboards for sending. |

Both are public values, not secrets. With `EMAIL_FROM` set, `alchemy.run.ts` binds `EMAIL` to
the API Worker and sets the web Worker's `ACCOUNT_EMAIL=on`, which shows "Forgot password?" on
the login page. With `EMAIL_SENDING_ZONE_ID` set as well, it declares
`Cloudflare.Email.SendingSubdomain` for the domain of `EMAIL_FROM`.

Without mail, sign-in methods still work: Google is linked from Account after signing in with the
password. Only the confirmation and reset links are missing.

## Turning it on in production

The two lines are commented out in `platforms/cloudflare/deploy/.env.production.pass`, so a deploy
never fails on a permission the token does not have yet.

1. Give the production deploy token (`PartyRound Release / Deploy Production /
   CLOUDFLARE_API_TOKEN`) the zone permission **Email Sending: Edit** on `partyround.day`, in the
   Cloudflare dashboard (My Profile → API Tokens → edit the token). Editing keeps the token's value,
   so the vault needs no change. If the token is replaced instead, store the new value with the
   admin session (docs/secrets.md):

   ```sh
   pp admin login
   read -rs -p "New token: " token; echo
   pp admin item update --vault-name "PartyRound Release" --item-title "Deploy Production" \
     --field "CLOUDFLARE_API_TOKEN=$token"
   unset token
   ```

2. Uncomment `EMAIL_FROM` and `EMAIL_SENDING_ZONE_ID` in `.env.production.pass` and merge to
   `main`. The deploy onboards `mail.partyround.day` (DKIM, SPF and return-path records on the
   zone) and binds the sender.
3. Check: sign up with an address you read, open the confirmation link; then "Forgot password?" on
   the login page.

## Account linking and why mail matters

better-auth links Google to an existing account with the same address only when that address is
confirmed (`requireLocalEmailVerified`). Otherwise anyone could register someone else's address
with a password and wait for its owner to sign in with Google. A Google sign-in that meets an
unconfirmed password account comes back to the login page with `account_not_linked`, and the page
offers two ways on:

- sign in with the password, then link Google in Account (`/app/account`), or
- set a new password by email. The reset link proves the address, so the reset also confirms it,
  signs out every session (`revokeSessionsOnPasswordReset`) and replaces the password, which shuts
  out whoever registered the address first. Google then opens the account.

Linking, unlinking and setting a password need a sign-in in the last 10 minutes
(`RECENT_SIGN_IN_SECONDS`); an account always keeps at least one way to sign in.
