repo=$(git rev-parse --show-toplevel)
cd "$repo"

pnpm install --frozen-lockfile
pnpm vpr check
pnpm vpr typecheck
pnpm vpr test
pnpm vpr build
pnpm audit --prod
