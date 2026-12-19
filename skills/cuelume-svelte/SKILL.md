---
name: cuelume-svelte
description: Adds and edits interaction sounds in SvelteKit 3 apps with the cuelume-svelte package (InteractionSounds, data-cuelume-* attributes, play, sound). Use when an app should sound on clicks, typing, navigation, success or error, when adding a mute button for UI sounds, when choosing a cue, or when a cue is silent, doubled or too loud.
license: MIT
---

# Interaction sounds with cuelume-svelte

Cuelume plays the sounds. This package mounts it in a SvelteKit layout, sounds navigations, remembers
the visitor's mute and sets a level per cue. It needs SvelteKit 3 and Svelte 5.

## Set up

In a project without it, run this. It installs the package, mounts it in the root layout and adds a
mute button, and asks nothing. `mute:no` leaves the button out. Name the project's own package manager
after `--install`: `npm`, `pnpm`, `yarn` or `bun`.

```bash
npx sv add cuelume-svelte=mute:yes --install npm --no-download-check --no-git-check
```

By hand, `npm install cuelume-svelte` and mount the component once, in the root layout:

```svelte
<script>
	import { InteractionSounds, sound } from 'cuelume-svelte';

	let { children } = $props();
</script>

<InteractionSounds volume={0.5} />
<button aria-pressed={sound.enabled} onclick={sound.toggle}>Sound</button>

{@render children()}
```

## Rules

- **Mount `InteractionSounds` once.** Two mounted at a time each play every navigation.
- **Import from `cuelume-svelte`, not `cuelume`.** It exports all of cuelume, and its `play`, `press`
  and `setVolume` keep to the layout's levels. Don't call cuelume's `bind()`: the component does.
- **Leave links between pages unmarked.** Navigations sound on their own, so a marked link sounds
  twice.
- **Mark controls with an attribute, play outcomes from code.** A click is a `tap`. `success` is for
  when the thing has succeeded, not for the click that asked for it.
- **Call `sound.prime()` in the click when the cue comes after an `await`.** Browsers start audio only
  from a gesture, and drop a first cue played later.
- **Use `sound` for the mute, on an unmarked button.** It stores the choice itself, tells the site's
  other tabs, and plays `toggle` when turned on.
- **Never sound hover, streamed tokens, or a number that keeps changing.** Play one cue at the end.

## Controls

```svelte
<button data-cuelume-tap>Save</button>
<button data-cuelume-tap data-cuelume-emphasis="subtle">Skip</button>
<button data-cuelume-tap="open">Show details</button>
<input data-cuelume-type />
<input type="checkbox" data-cuelume-toggle />
<select data-cuelume-select><option>One</option><option>Two</option></select>
```

The attributes are `data-cuelume-tap`, `-type`, `-select`, `-toggle`, `-open`, `-close` and
`-navigate`. A value plays another cue than the attribute's own. `data-cuelume-emphasis` is `subtle`
or `strong`, and `data-cuelume-theme` changes the theme. Both also work from a parent element. To
turn an attribute off, give it `undefined`: with `false` it still sounds.

Svelte doesn't type-check these on an element, and a misspelt cue plays the attribute's own. Take the
names from the table of cues below. In development, a page that is open in a browser warns of every
misspelt attribute, cue, theme and emphasis on it, with the file and line. Look for `[cuelume-svelte]` in
the browser's console, or in the dev server's output: Vite repeats the warnings there when an agent
runs it.

A dialog also closes without a click, on Escape. So mark the button that opens it, and play `close` from
the dialog, not from the buttons in it:

```svelte
<script>
	import { play } from 'cuelume-svelte';

	/** @type {HTMLDialogElement | undefined} */
	let dialog = $state();
</script>

<button data-cuelume-open onclick={() => dialog?.showModal()}>Delete</button>
<dialog bind:this={dialog} onclose={() => play('close')}>
	<button onclick={() => dialog?.close()}>Keep it</button>
</dialog>
```

## Outcomes

```svelte
<script>
	import { play, sound } from 'cuelume-svelte';

	let { text = 'Copied text' } = $props();

	async function copy() {
		sound.prime();
		try {
			await navigator.clipboard.writeText(text);
			play('success', { emphasis: 'subtle' });
		} catch {
			play('error');
		}
	}
</script>

<button onclick={copy}>Copy</button>
```

`play(cue, options)` takes `emphasis`, `theme`, `volume`, `direction` (`'forward'` or `'back'`) and
`duration` in milliseconds, for `count`.

`loading` plays once and ends by itself. For work slow enough to need it, play it in place of the
button's `tap`, and then `success` or `error`.

## Cues

| Cue         | Plays for                                             |
| ----------- | ----------------------------------------------------- |
| `tap`       | Buttons and other direct actions                      |
| `type`      | Typing in a text field                                |
| `select`    | Picking from a list, menu, tabs or radio buttons      |
| `toggle`    | A switch or checkbox                                  |
| `open`      | A menu, dialog or accordion opening                   |
| `close`     | The same closing; with strong emphasis, a deletion    |
| `navigate`  | Pages, which sound on their own; carousels, from code |
| `success`   | Something confirmed: saved, sent, paid                |
| `warning`   | Done, but needs a look                                |
| `error`     | A failure or a refusal                                |
| `loading`   | Slow work starting                                    |
| `ready`     | A result has arrived, with nothing to confirm         |
| `attention` | Work that is stopped until the user answers           |
| `count`     | A number animating to a new value, once, as it starts |

## Props of `InteractionSounds`

| Prop         | Default     | What it does                                                                                      |
| ------------ | ----------- | ------------------------------------------------------------------------------------------------- |
| `navigate`   | `true`      | `false` for silent navigations, or a function from the navigation to cue options, `null` for none |
| `theme`      | `'default'` | `'default'`, `'mech'`, `'bubble'` or `'press'`                                                    |
| `volume`     | `1`         | 0 to 1, for every cue                                                                             |
| `levels`     | none        | Multiplies the volume cue by cue. The product is at most 1                                        |
| `sync`       | `true`      | Takes up a mute made in another tab                                                               |
| `startMuted` | `false`     | Silent until the visitor turns sound on, which is then remembered                                 |

With `startMuted`, the app needs the mute button: nothing else turns sound on. If `src/app.html` has the
script that `sv add` puts there, change its `=== 'off'` to `!== 'on'`, so that the button is right from
the first paint.

To change only some moves, start from `navigationCue`, which is what `navigate={true}` uses: it gives
the cue's options, or `null` for a navigation that should stay silent.

```svelte
<script>
	import { InteractionSounds, navigationCue } from 'cuelume-svelte';
</script>

<InteractionSounds
	navigate={(navigation) => {
		const cue = navigationCue(navigation);
		return cue && { ...cue, emphasis: 'subtle' };
	}}
	theme="mech"
	volume={0.6}
	levels={{ type: 0.5, error: 1.5 }}
/>
```

A section that should sound its own way mounts its own `InteractionSounds` in its layout. Then mount
the others in layout groups beside it, not in the root layout above it.

## When a cue is silent

1. `<html data-sound="off">` means it is muted: by the visitor if `localStorage.sound` is `off`, or by
   `startMuted` if there is no choice yet.
2. No gesture yet on this page. Browsers block audio until a click or a key press.
3. It played after an `await`, without `sound.prime()` in the click.
4. The control is outside every layout that mounts `InteractionSounds`.

You can't hear the result, so say what should sound where, and ask the user to listen.
