# Operations

Secrets, the vaults and the CI token: [secrets.md](secrets.md).

## Production playtest

After a deploy, `platforms/cloudflare/playtest/src/production.test.ts` plays the Quiz
playthrough on the live site: the smoke host signs in, opens a room, creates a three-question
pack and pairs a TV; three throwaway guests join by the code, one drops out and comes back, and
everyone's final scores are checked. Whatever happens, the pack is deleted and the room archived
(rooms are never deleted). Guests are tokens only, so nothing else is left behind.

It needs a host account that exists only for this:

1. The owner signs up on https://partyround.day as **Release Smoke** with the address
   `release-smoke@partyround.day` (not `@example.com`: those QA accounts are swept) and a long
   random password.
2. The owner adds two hidden fields to `PartyRound Release/Deploy Production`:
   `SMOKE_HOST_EMAIL` and `SMOKE_HOST_PASSWORD`.
3. The Deploy workflow gets a **Playtest production** step after the smoke test, which loads
   `platforms/cloudflare/playtest/.env.playtest.pass` through `.github/actions/proton-pass-env`
   and runs `pnpm --filter @partyround/cloudflare-playtest prod` with a timeout. A failure turns
   the run red; nothing is rolled back.

By hand, from a checkout:

```sh
pp run --env-file platforms/cloudflare/playtest/.env.playtest.pass -- \
  pnpm --filter @partyround/cloudflare-playtest prod
```

## Image sweep

Pack pictures live as an `images` row in D1 plus their bytes in the `partyround-images` R2
bucket. Removing a picture from a pack does not delete it, because a room keeps a copy of its
pack's content in Durable Object storage until it has been idle for a day. The **Image sweep**
workflow (`.github/workflows/image-sweep.yml`, code in
`platforms/cloudflare/deploy/src/image-sweep.ts`) removes what is left over.

A picture is removed only when all of these hold:

- No pack, game night, room (plan, settings, cover) or user row contains its id.
- It was stored more than 30 days ago (the grace period).
- Its owner has not edited a pack or used a room in those 30 days, so no room can still hold a
  copy of a pack that named it.

The delete statement checks the first and last rules again, so a picture that a pack names
between the report and the delete stays. R2 objects under `images/` without a row and older than
the grace period are removed as well.

Run it by hand from the Actions tab or with the GitHub CLI; it never runs on a schedule:

```sh
gh workflow run "Image sweep" -f mode=report   # counts and lists, changes nothing
gh workflow run "Image sweep" -f mode=delete   # removes what the report lists
```

The job summary lists each picture by a short id prefix, its source, size and date. The logs of
this public repository are public, so the full ids and owners are never printed.
