<!--
	@component
	Interaction sounds, played by cuelume: mount once in a layout. It restores the visitor's sound
	preference, binds every data-cuelume-* control in the document (unbinding when the layout
	unmounts, hot reloads included), warms audio up once the page is idle, and plays `navigate` on
	client-side navigations, falling on Back, so moving between pages sounds without marking every
	internal link.

	`navigate` can also be a function from the navigation to the cue's options (or null for
	none), for a section whose moves mean more than forward and back: a zoom going deeper.

	A choice made in one tab reaches the site's other open tabs at once. `sync={false}` opts out:
	a tab then keeps the setting it opened with until it is changed there or reloaded.

	`startMuted` keeps the site silent until the visitor turns sound on, which is then remembered. It
	needs a button that calls `sound.toggle`, as nothing else turns sound on.

	`theme` (default, mech, bubble or press) and `volume` (0 to 1) shape every cue while the layout
	is up, and go back to cuelume's own when it unmounts. An element's data-cuelume-theme, or a
	theme or volume from `navigate`, still applies to its own cues. `levels` multiplies the volume
	cue by cue, `{ navigate: 0.5, error: 1.5 }`, and leaves the others at 1.

	Nothing of cuelume's is out of reach: this package exports all of it, and its attributes work
	as they do without this. Code that plays cues itself imports from here, to keep to the levels.
-->
<script>
	import { onMount } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { DEV } from 'esm-env';
	import { watchAttributes } from './dev.js';
	import { navigationCue } from './navigation.js';
	import { sound } from './sound.svelte.js';
	import { bindControls, play, setVoice } from './voice.js';

	/** @import { InteractionSoundsProps } from './types.js' */

	/** @type {InteractionSoundsProps} */
	let { navigate = true, sync = true, startMuted = false, theme, volume, levels } = $props();

	$effect(() => setVoice({ theme, volume, levels }));

	onMount(() => {
		sound.restore(startMuted);
		const unbind = bindControls();
		const unwatch = DEV ? watchAttributes() : undefined;
		// Audio warms up once the page has settled, not in the click that first sounds; and the
		// visitor's first press, a click's length before its navigation, builds cuelume's output.
		const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1000));
		const cancel = window.cancelIdleCallback ?? clearTimeout;
		const warming = idle(() => sound.warm(), { timeout: 2000 });
		const press = () => sound.warm();
		window.addEventListener('pointerdown', press, { capture: true, once: true, passive: true });
		return () => {
			cancel(warming);
			window.removeEventListener('pointerdown', press, true);
			unbind();
			unwatch?.();
		};
	});

	// beforeNavigate runs a few microtasks after the click or key press that starts the move,
	// before the next page loads: the cue sounds at once, within the gesture's activation,
	// which is what lets audio start. A first cue the browser still blocks is dropped, and
	// cuelume starts audio on the next gesture.
	beforeNavigate((navigation) => {
		if (!navigate) return;
		const cue = typeof navigate === 'function' ? navigate(navigation) : navigationCue(navigation);
		if (cue) play('navigate', cue);
	});
</script>

<svelte:window onstorage={sync ? sound.follow : undefined} />
