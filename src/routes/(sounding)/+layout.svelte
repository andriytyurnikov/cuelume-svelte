<script>
	import { InteractionSounds, sound } from '#lib';
	import { settings } from '../settings.svelte.js';

	let { children } = $props();
</script>

<InteractionSounds {...settings} />

<p><button aria-pressed={sound.enabled} onclick={sound.toggle}>Sound</button></p>

{@render children()}
