repo=$(git rev-parse --show-toplevel)
cd "$repo"

# pp comes from the Mac (the agent session); the key references live in the template.
pp run --env-file platforms/tvos/release/.env.testflight.pass -- \
  platforms/tvos/release/tv-testflight.sh "$@"
