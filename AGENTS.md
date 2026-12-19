# cuelume-svelte, for agents

Cuelume's interaction sounds for SvelteKit 3 and Svelte 5. The npm package is `src/lib`; `src/routes`
is a demo, which the e2e tests run on. `README.md` says how it is used, and lists the commands.

Before a change is done: lint, check, `bun test`, `bun run test:e2e` and `bun run prepack`.

## The library

- `voice.js` gives each cue a level by moving cuelume's one volume just before the cue plays and back
  just after. That rests on how cuelume works inside: it reads its volume as a cue plays, and
  listens on the document while events are captured. `e2e/levels.spec.ts` plays the real cuelume
  and fails if either changes, so run it on every cuelume update.
- `sound.svelte.js` is the visitor's mute. Its `localStorage` key and `data-sound` attribute are
  public: sites set the attribute from their own `app.html`, and visitors' choices are stored.
- `navigation.js` decides which navigations sound. It is pure.
- Never narrow cuelume. `index.js` exports all of it, the volume is touched only for a cue that has a
  level, and a test in `voice.spec.js` fails `bun run check` if an export goes missing.

It is JavaScript with JSDoc types, not TypeScript. The types on npm are made from those comments, so
they are documentation for users too.

## Tests

- `bun test` runs no Vite plugins, so a spec there can't import `.svelte` or `.svelte.js` files. What
  needs them goes in `e2e`.
- See a new test fail before trusting it: break the line it is for.

## What reaches the public

Ask before either of these.

- A push to `main`.
- A pushed `v*` tag, which publishes to npm for good. A published version can't be replaced.
