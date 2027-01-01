# PartyRound MCP server

PartyRound is a remote [MCP](https://modelcontextprotocol.io) server. Connect it to Claude and
ask for something like "prepare the materials for three game nights for my company": Claude reads
each game's rules, writes the content, saves validated packs to your Library and assembles game
nights in your account.

- Endpoint: `https://partyround.day/api/mcp` (Streamable HTTP)
- Sign-in: OAuth 2.1 with your PartyRound account. The client registers itself; you approve it
  on a consent screen.
- Disconnect any time from the dashboard: **Connected apps** › **Disconnect**. The app loses
  access at once.

## Connect

People connect from [partyround.day/claude](https://partyround.day/claude)
(`platforms/web/app/src/routes/claude`, texts under `claude_*` in the web app's messages). It is
the one place for the steps for Claude.ai, Claude Desktop and Claude Code, the example requests,
the limits and how to disconnect, in English and Russian; change them there. The app's Library,
new-pack and game-night pages and the dashboard's **Connected apps** card link to it, and so do
the landing page and the footer.

In short: Claude.ai and Desktop take a custom connector with the URL above; Claude Code takes
`claude mcp add --transport http partyround https://partyround.day/api/mcp`, then `/mcp`.

## Permissions

| Scope            | Lets the app                                                           |
| ---------------- | ---------------------------------------------------------------------- |
| `library:read`   | read games, packs and game nights                                      |
| `library:write`  | create, change, duplicate and delete packs and game nights; start them |
| `offline_access` | stay connected (refresh tokens) until you disconnect it                |

A client granted only `library:read` sees `list_games`, `list_packs`, `get_pack`,
`list_game_nights`, `get_game_night` and `check_questions`, and none of the write tools.

## Tools

Every result carries a `link` to the item in the PartyRound web app.

| Tool                | Does                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------- |
| `list_games`        | Every game: id, player counts, rules summary and rules, authoring guide, pack JSON Schema |
| `list_packs`        | Your packs, optionally for one game                                                       |
| `get_pack`          | One pack with its content                                                                 |
| `create_pack`       | Saves a new pack for a game                                                               |
| `update_pack`       | Replaces a pack's title, language and content                                             |
| `delete_pack`       | Deletes a pack no game night uses                                                         |
| `duplicate_pack`    | Copies a pack                                                                             |
| `list_game_nights`  | Your game nights                                                                          |
| `get_game_night`    | One game night with its rounds                                                            |
| `create_game_night` | Title, ISO date, notes and rounds, each `{ gameId, packId }` or `{ gameId, newPack }`     |
| `update_game_night` | Replaces a game night                                                                     |
| `delete_game_night` | Deletes a game night                                                                      |
| `start_game_night`  | Opens a room with the first game loaded: join code and links for host, players and TV     |
| `upload_image`      | Stores a picture (`base64` bytes or a public https `url`) and returns its `imageId`       |
| `check_questions`   | Finds candidate questions your groups already played or keep in packs; recent themes      |

`check_questions` takes up to 100 `{ question, answer, theme? }` and returns each candidate that
repeats a known question (the same question, the same specific answer, or nearly the same words)
or an earlier candidate, with the recent themes and answers to avoid. The index behind it holds
every saved pack's questions, every pack loaded into a room and every quiz generated for one
(`used_questions` in D1); the web app's generators check against it too.

Pack content is validated with the same schema the web editor uses. A rejected pack comes back
as a tool error that names the field and the limit (for example a ninth option under
`pack.content.questions[0].options`: at most 8 items), so Claude can fix it and try again.
Library refusals come back the same way: an unknown or another user's pack or night ("No pack
… in this account"), a pack a night still plays, a round whose pack is for another game.
Packs Claude saves are marked with the source `mcp` and show a "Claude" badge in the Library.

### Games

Every tool names a game by its id. `list_games` returns each one with its rules, its
`authoringGuide` and the JSON Schema of a pack's `content`. Its `players` gives `min` and `max`
and the host's part: `plays` (the host is one of them) or `presents` (the host leads and judges,
on top of them).

| Id         | Players        | A pack's `content`                                                         |
| ---------- | -------------- | -------------------------------------------------------------------------- |
| `who-am-i` | 2–20           | `{ theme?, roles: [{ name, hint?, image? }] }`                             |
| `quiz`     | 2–20           | `{ questions: [{ id, question, controlType, options, correctAnswers… }] }` |
| `board`    | 2–8 and a host | `{ set: { id, title, locale, rounds: [round, round], final } }`            |

Board (in Russian «Табло») is a quiz on a board of themes. A set's shape:

- Each `round` has exactly 5 `themes`, and each theme has a `title` and exactly 5 `questions`
  from easiest to hardest. A question's value comes from its position: 100–500 in round one,
  200–1000 in round two.
- A question is `{ question, answer, image?, special? }`. `special` is `"gift"` (the player in
  control hands it to another player) or `"bid"` (players bid for it), at most 3 a round.
- `final` is `{ theme, question, answer, image? }`.

The same checks run as in the web editor, so a round with a fourth special or a theme short of a
question comes back as a tool error naming the field. A game night may mix Board rounds with the
other games, from saved packs or inline `newPack`s.

Signal is no longer offered. No tool lists or accepts it, and `signal` is refused wherever a game
is named. Packs and nights saved for it are not deleted; they no longer appear in any list.

### Pictures

Quiz questions and their options, Who Am I roles and Board questions can carry a picture
under `image` (each game's `authoringGuide` says where). A picture is either:

- `{ "imageId": "…", "alt": "…" }`: a picture already in the account, from `upload_image` or the
  web editor. Another user's id is refused.
- `{ "generate": "<prompt>", "alt": "…" }`: `create_pack`, `update_pack` and `newPack` rounds draw
  it with the configured image model while saving, store it like an upload and save the pack with
  its `imageId`. The prompt becomes the alt text unless `alt` is given.

`upload_image` takes exactly one of:

- `base64`: the file's bytes, at most 5 MB. Claude copies base64 into the call by hand, so this
  works for small files (a few KB); larger pictures go by `url`.
- `url`: a public `https` address the server downloads. Only port 443 and host names are
  accepted (no IP addresses, `localhost`, `.local` or `.internal` names). Every redirect is
  checked again, at most 3 are followed, the download stops at 5 MB and after 10 seconds.

Either way the server reads the bytes, not the label: a file must really be PNG, JPEG, WebP or
GIF, whole (a cut or padded file is refused), and at most 8192 pixels on a side. A game never
holds an outside URL; players' phones and the TV load pictures from `/api/images/{imageId}`.

Example: "Prepare a quiz about European flags with a picture for every option" makes Claude
save a quiz whose options carry `{ "generate": "The flag of Portugal, flat, no text" }`.

### Resources and prompts

- `partyround://games/{gameId}/rules`: each game's rules as markdown.
- `prepare_game_night` (prompt): takes the audience, number of nights, games, language and tone,
  and walks Claude through the tools above.

## Example

> Prepare three game nights for my 25-person design team, in English, playful but work-safe.
> Use Quiz, Who Am I and Board each night.

Claude calls `list_games`, writes and saves one pack per game per night with `create_pack` (or
inline in `create_game_night`), assembles three nights with `create_game_night`, and answers
with links to each night. When
you're ready to play, ask "start the first night": `start_game_night` returns the join code and
links.

## Limits

Per user, every 10 minutes: 600 MCP requests and 120 writes. Over the limit, requests get
HTTP 429 with `Retry-After`. Drawn pictures share the web app's image quota: 60 every 10 minutes,
enough for a fully illustrated 50-question quiz.

## How it works

- `platforms/cloudflare/worker/src/lib/runtime/worker-edge.ts` routes `/mcp` to the user's
  `MCP_DO` Durable Object (by the token's subject) and serves OAuth discovery under `/.well-known/*`. The web app
  proxies `/api/*` and `/.well-known/oauth-*` to the API Worker.
- `platforms/cloudflare/worker/src/mcp-do.ts` hosts the Effect `McpServer` (`effect/ai`): the
  sessionful MCP revisions keep sessions in memory, so each user's requests reach one instance.
  The request gate (token, grant, quota) and the transport are in
  `platforms/cloudflare/worker/src/lib/platform/mcp`.
- `server/mcp` (`@partyround/server-mcp`) defines the tools (`Tool`/`Toolkit` with Effect
  Schemas), resources, the prompt, the quota and the scopes. The library
  tools call the same `PackService`, `GameNightService` and `RoomPlanService` as the web app,
  and their parameters reuse the protocol's `PackDraft` and each game's `PackContent`, so a game
  registered in `games/registry` reaches every tool without MCP code of its own.
- The tests in `platforms/cloudflare/worker/src/lib/platform/mcp` drive the tools through a real
  MCP client; `board-tools.test.ts` walks Board end to end (list, create, update, a night) and
  checks that Signal is refused.
- OAuth is `@better-auth/mcp` (built on `@better-auth/oauth-provider`) with the `jwt` plugin:
  dynamic client registration, PKCE, JWT access tokens bound to the `/api/mcp` resource. The
  consent screen is `platforms/web/app/src/routes/oauth/consent`.

### Local development

```sh
wrangler dev --local                         # API Worker on :1337, with D1 migrations applied
PARTYROUND_API_ORIGIN=http://localhost:1337 pnpm dev:vite
claude mcp add --transport http partyround-local http://localhost:5173/api/mcp
```

Set `BETTER_AUTH_URL=http://localhost:5173/api/auth` and a `BETTER_AUTH_SECRET` for the Worker;
the issuer, the MCP resource and the consent page are derived from `BETTER_AUTH_URL`.
