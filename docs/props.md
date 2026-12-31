# Prop plan

Where every 3D prop is shown, what each place should show instead, and the one prompt that keeps
new props in one style. New props go through `platforms/web/app/scripts/build-props.sh` (trim, WebP, sizes) and
are drawn with `Prop` (`$lib/components/prop`).

## Inventory (December 2026)

A repeated prop is marked ×n with the number of places it is shown.

| Page                                                      | Slot                                       | Prop                                                                       | Repeats        |
| --------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------- | -------------- |
| Home                                                      | Hero scene                                 | game-room-hero                                                             |                |
| Home                                                      | Fact: no player accounts                   | lobby-invite-stage                                                         | ×8             |
| Home                                                      | Fact: 3 games                              | game-props-collage                                                         | ×2             |
| Home                                                      | Fact: nothing to install                   | mystery-role-token                                                         | ×3             |
| Home                                                      | How it starts 1–3                          | landing-how-open-room, -gather-seats, -run-round                           |                |
| Home                                                      | Made for: remote, parties, teams, classes  | player-name-token, host-pass-stage-cutout, timer-puck, question-card-stack | ×2, ×3, ×2, ×3 |
| Home, game pages                                          | Game cards                                 | who-am-i-stage-cutout, quiz-podium-stage-cutout, board-card                | ×4, ×3         |
| Every public page                                         | CTA band                                   | invite-code-tile-cutout                                                    | ×5             |
| /online-party-games                                       | Hero scene                                 | lobby-invite-stage                                                         |                |
| /online-party-games                                       | Features 1–3                               | invite-code-tile, mystery-role-token, player-name-token                    |                |
| /who-am-i-game-online                                     | Steps                                      | mystery-role-token, who-am-i-stage-cutout, host-pass-stage-cutout          |                |
| /quiz-game-with-friends                                   | Hero, steps                                | quiz-podium-stage-cutout, question-card-stack, lobby-invite-stage          |                |
| /category-quiz-game                                       | Hero, steps                                | board-grid, board-question, board-final (flat SVGs)                        |                |
| /claude                                                   | Writes packs, plans nights, opens the room | question-card-stack, timer-puck, invite-code-tile                          |                |
| /login, /forgot, /reset, /verified, /join, /oauth/consent | Auth scene                                 | lobby-invite-stage                                                         |                |
| /signup                                                   | Auth scene                                 | host-pass-stage-cutout                                                     |                |
| Dashboard                                                 | Prepare: library, nights, TV               | question-card-stack, game-props-collage, invite-code-tile                  |                |
| Library, nights, room tools                               | Game tile                                  | who-am-i-stage-cutout, quiz-podium-stage-cutout, board-grid                |                |
| Library, nights, dashboard rooms, pack picker             | Empty states                               | marks and icons, no prop                                                   |                |

## Subjects

No subject twice on one page, at most twice across the site.

| Place                                  | Subject                                                                                                                                                           |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home facts                             | a guest pass with a room code (no accounts); three game tokens on a tray (3 games); a phone beside a small TV with a dashed outline (TV optional)                 |
| Made for                               | headset on a laptop (remote); string lights over a sofa table (parties); a meeting-room clicker with a timer (teams); a school bell on a stack of books (classes) |
| CTA band                               | a ticket stub with a room code                                                                                                                                    |
| /claude                                | a pen over a question card (writes packs); a calendar card with three game slots (plans nights); a key in a room-code ticket (opens the room)                     |
| Board                                  | a board stage with category tiles; a gift box; a bid paddle; a final-round envelope                                                                               |
| Quiz                                   | a buzzer with answer tiles; a podium (kept)                                                                                                                       |
| Who Am I                               | a forehead card with a question mark; a mystery role token (kept)                                                                                                 |
| Library empty                          | an open pack box                                                                                                                                                  |
| Nights empty                           | a calendar with a party hat                                                                                                                                       |
| Dashboard rooms empty                  | an open door with a welcome mat                                                                                                                                   |
| Pack picker empty                      | an empty card holder                                                                                                                                              |
| Account                                | a name badge on a lanyard                                                                                                                                         |
| TV pairing (/display, /pair, /link-tv) | a TV remote beside a QR card                                                                                                                                      |
| Errors and 404                         | a fallen card stack with a question mark                                                                                                                          |
| Auth (login family)                    | a door with a code keypad                                                                                                                                         |
| Signup                                 | a host badge on a stage                                                                                                                                           |

## Prompt template

Every generation uses this text with only `{subject}` changed, and attaches two existing props
as style references: `timer-puck.png` and `question-card-stack.png`.

> A single {subject}, as a glossy toy-like 3D prop. House palette: cream, teal, coral and gold
> trim, soft clay-like materials with lacquered highlights. Three-quarter top view, centred,
> the whole object in frame. One soft contact shadow under it, nothing else. Transparent
> background, no floor, no text, no logos, no people. Match the lighting, materials and
> proportions of the reference images.

Budget: about 40 generations, the best per subject kept. Then `scripts/build-props.sh`, a
contact sheet for the owner, and only after the pick the props are wired into `Prop`.

## First batch (31 December 2026)

Generated with `gemini-3.1-flash-image` at 1K, 32 calls for 26 subjects. The key is the macOS
Keychain item `partyround-gemini` (account `agents`), read into the generating process only.

- Gemini returns no alpha channel, so the prompt asks for a "plain flat medium grey background"
  in place of a transparent one, and macOS Vision's subject lift
  (`VNGenerateForegroundInstanceMaskRequest`) cuts the object out. A white ground left holes
  where cream parts met it. The cut-out drops the contact shadow; `Prop` stands it on the floor.
- In the repo, wired by this batch: guest-pass, game-tray and phone-tv (home facts);
  remote-headset, party-lights, team-clicker and class-bell (made for); ticket-stub (every CTA
  band); pen-card, night-calendar and room-key (/claude); board-stage (the Board game card,
  game tile and first step), buzzer-tiles and bid-paddle (Board steps); guest-pass (Quiz
  invite step); forehead-card (Who Am I step 2); keypad-door (login family, join, OAuth
  consent); host-stage (signup).
- Generated but not yet placed (kept with the contact sheet, outside the repo): gift-box,
  final-envelope, pack-box, party-calendar, welcome-door, card-holder, name-badge, remote-qr,
  fallen-cards for the empty states, account, TV pairing and errors.
