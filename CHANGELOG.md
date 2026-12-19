# Changelog

## 1.3.0 (2026-12-19)

- `startMuted` keeps the site silent until the visitor turns sound on, which is then remembered.

## 1.2.0 (2026-12-19)

- The console's warnings of misspelt attributes have the file and line. The same mistake on two lines is
  now told of twice.

## 1.1.0 (2026-12-19)

- In development, the browser's console warns of a misspelt cue, attribute, theme or emphasis on any
  element, where Svelte checks nothing, and of `false`, which doesn't turn an attribute off. Production
  builds have none of it.

## 1.0.1 (2026-12-19)

Corrects what 1.0.0 says of the typed attributes, in the README and the skill. They are checked on
components that take them, in spreads and in typed objects. They are not on an element itself, where
Svelte checks no `data-*` attribute, so a misspelt cue there plays the attribute's own.

## 1.0.0 (2026-12-19)

The first stable version: from here on, a breaking change means a new major version.

- `npx sv add cuelume-svelte` sets the package up with Svelte's CLI: it mounts `InteractionSounds` in
  the root layout, and adds a mute button if wanted.
- A skill for coding agents comes with the package, in `skills/cuelume-svelte`.
- Cuelume's attributes are typed: editors suggest the cues, and a misspelt one is an error. So is
  `false`, which never turned one off: use `undefined`.
- Types for the `navigate` function and the props, `Navigate` and `InteractionSoundsProps`, and docs on
  each prop.
- More npm keywords, and README examples that can be copied whole.

## 0.2.0 (2026-12-19)

The same code as 0.1.0. This is the first version published by the release workflow, so npm can show
which commit and build it came from.

## 0.1.0 (2026-12-19)

The first release, taken out of [andriytyurnikov.me](https://andriytyurnikov.me): `InteractionSounds`,
the component a layout mounts, with `navigate`, `theme`, `volume`, `levels` and `sync`; `sound`, the
visitor's mute, remembered and shared between tabs; `navigationCue`; and everything cuelume exports.
