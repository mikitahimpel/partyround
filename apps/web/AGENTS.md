# Web App Rules

## Module Imports

Never import from module internals. Always import through the module's `index.ts`.

```ts
// WRONG — importing from module internals
import RoleCard from "$lib/modules/game/core/role-card.svelte";
import { getActionsContext } from "$lib/modules/game/core/actions-context";

// CORRECT — import through submodule index
import { RoleCard, getActionsContext } from "$lib/modules/game/core";
```

Submodule paths are allowed — each submodule has its own `index.ts`:

- `$lib/modules/game/core` — contexts, collections, shared components
- `$lib/modules/game/quiz` — quiz components and game flow
- `$lib/modules/game/who-am-i` — who-am-i components and game flow
- `$lib/modules/room` — room components and services
- `$lib/modules/auth` — auth forms and services
- `$lib/modules/dashboard` — dashboard services
- `$lib/core` — ApiClient, WsClient, SessionStore, AuthContext

## Component Architecture

- Modules export building blocks (components, services, contexts)
- Pages compose building blocks — no business logic in pages
- Each game mode has its own game component (`WhoAmIGame`, `QuizGame`) that handles its phases internally

## Testing

- Server: mock repositories with `Layer.succeed`, use `Effect.runPromise`
- Web: use `@testing-library/svelte`, create wrapper components for context injection
- No import mocks — use Effect DI (server) or Svelte context (web)
