# Changelog

## 0.3.0 (unreleased)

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
