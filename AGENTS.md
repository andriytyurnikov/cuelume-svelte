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
  public: sites set the attribute from their own `app.html`, and visitors' choices are stored. `on` is
  stored only under `startMuted`: elsewhere no entry means on, and sites may rely on that.
- `navigation.js` decides which navigations sound. It is pure.
- Never narrow cuelume. `index.js` exports all of it, the volume is touched only for a cue that has a
  level, and a test in `voice.spec.js` fails `bun run check` if an export goes missing.
- `sv.js` is the add-on behind `npx sv add cuelume-svelte`. Svelte's CLI runs it without installing
  the package's dependencies, so it may import only `sv`, `@sveltejs/sv-utils` and Node's own modules.
- `dev.js` warns of misspelt attributes in the browser's console, in development only. It may not warn of
  anything cuelume plays, its deprecated names included, nor reach a production build. It has the file
  and line from `__svelte_meta`, which is internal to Svelte: `e2e/consumer.spec.ts` fails if that goes.
- `skills/cuelume-svelte/SKILL.md` is published too, for agents in the apps that use this. Change it
  with the README whenever a prop, an export or a cue changes. `skill.spec.js` fails if it leaves one
  out.

It is JavaScript with JSDoc types, not TypeScript. The types on npm are made from those comments, so
they are documentation for users too. What JSDoc can't give is in `types.d.ts`: docs for each prop, and
cuelume's attributes, which Svelte checks on components but not on elements. `e2e/types.ts` says what TypeScript should accept and refuse.

## Tests

- `bun test` runs no Vite plugins, so a spec there can't import `.svelte` or `.svelte.js` files. What
  needs them goes in `e2e`.
- `e2e/consumer.ts` makes an app outside the repo with the real `sv` CLI and the packed package, and
  type-checks and builds every `svelte`, `js` and `ts` example of the README and the skill in it. So write
  examples whole, imports included.
- See a new test fail before trusting it: break the line it is for.

## What reaches the public

Ask before either of these.

- A push to `main`.
- A pushed `v*` tag, which publishes to npm for good. A published version can't be replaced.
