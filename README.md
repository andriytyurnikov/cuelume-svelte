# cuelume-svelte

[Cuelume](https://github.com/danielwh2/cuelume)'s interaction sounds for SvelteKit. Cuelume plays the
sounds. This adds what it leaves to the app: one component in a layout, a sound on every
navigation, a mute that is remembered, and a loudness for each cue.

Cuelume is by Daniel Belyi. This package is a separate project, not an official part of it.

## Install

```bash
npm install cuelume-svelte
```

It needs SvelteKit 3 and Svelte 5, and brings cuelume with it.

## Use

Mount `InteractionSounds` once, in a layout:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
	import { InteractionSounds } from 'cuelume-svelte';

	let { children } = $props();
</script>

<InteractionSounds volume={0.5} />

{@render children()}
```

Moving between pages now sounds, falling on Back, and so does every control with one of
[cuelume's attributes](https://github.com/danielwh2/cuelume#quick-start):

```svelte
<button data-cuelume-tap>Save</button>
<input data-cuelume-type />
```

Play the rest from your code, as what they report happens:

```js
import { play } from 'cuelume-svelte';

play('success');
```

`Cuelume` is the same component by another name.

### Props

| Prop       | Default     | What it does                                                                                                                                |
| ---------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `navigate` | `true`      | Plays `navigate` on client-side navigations. `false` turns it off. A function gets the navigation and returns the cue's options, or `null`. |
| `theme`    | `'default'` | `default`, `mech`, `bubble` or `press`. An element's `data-cuelume-theme` still wins.                                                       |
| `volume`   | `1`         | From 0 to 1, for every cue.                                                                                                                 |
| `levels`   | none        | Multiplies the volume cue by cue: `{ navigate: 0.5, error: 1.5 }`. The product is at most 1, so leave room in `volume` for a level above 1. |
| `sync`     | `true`      | Takes up a mute made in another tab of the site. With `false`, a tab keeps its setting until it is changed there or reloaded.               |

Theme, volume and levels last as long as the layout, and then go back to cuelume's own. So a section
can sound its own way from a layout of its own, as long as only one `InteractionSounds` is
mounted at a time: two would each play the navigation.

### A mute for the visitor

```svelte
<script>
	import { sound } from 'cuelume-svelte';
</script>

<button aria-pressed={sound.enabled} onclick={sound.toggle}>Sound</button>
```

The choice is kept in `localStorage` under `sound`, as `off`, and `<html>` has `data-sound="off"`
while muted. Pages rendered on the server don't know it yet. To show a muted button from the first
paint, set the attribute in `src/app.html`, and style the button by it:

```html
<script>
	try {
		if (localStorage.getItem('sound') === 'off') document.documentElement.dataset.sound = 'off';
	} catch {
		// storage refused: sound stays on
	}
</script>
```

When a cue waits for something, such as a request, call `sound.prime()` in the click that starts
it. Browsers let audio start only from a gesture, and would drop a first cue played later:

```js
async function copy() {
	sound.prime();
	await navigator.clipboard.writeText(text);
	play('success');
}
```

### All of cuelume

Everything cuelume exports is exported here too, types included. Import it from `cuelume-svelte`
rather than `cuelume`: `play`, `press` and `setVolume` are this package's versions, which keep to
`levels`, and the rest is cuelume's own. Cuelume's deprecated attributes (`data-cuelume-hover`, `-press` and
`-release`) work, but at the plain volume, without a level.

`navigationCue` is what `navigate={true}` uses, for a `navigate` function that only changes some
moves:

```svelte
<script>
	import { InteractionSounds, navigationCue } from 'cuelume-svelte';

	/** Going into a document is a bigger step than going along the list. */
	const navigate = (navigation) => {
		const cue = navigationCue(navigation);
		return cue && navigation.to.route.id === '/docs/[id]' ? { ...cue, emphasis: 'strong' } : cue;
	};
</script>

<InteractionSounds {navigate} />
```

## Develop

```bash
bun install
bun run dev        # a page to try every cue on
bun run lint
bun run check      # types
bun test
bun run test:e2e   # builds that page, then Chromium, WebKit and Firefox
bun run prepack    # dist/, as npm gets it
```

The library is in `src/lib`, the demo in `src/routes`.

### Release

Set the version in `package.json`, date its section in `CHANGELOG.md` (`## 0.1.0 (2027-01-31)`), and
commit both to `main`. Then push the version's tag:

```bash
git tag v0.1.0
git push origin v0.1.0
```

Once the tests pass, the package goes to npm and its notes to GitHub. A version such as
`0.2.0-next.0` goes out under npm's `next` tag, not `latest`.

## Licence

MIT, as cuelume is.
