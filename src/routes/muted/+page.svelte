<script>
	import { InteractionSounds, sound } from '#lib';
	import { settings } from '../settings.svelte.js';
</script>

<InteractionSounds {...settings} startMuted />

<h1>Starts muted</h1>

<p>Nothing sounds here until you turn sound on. That is then remembered.</p>

<button aria-pressed={sound.enabled} onclick={sound.toggle}>Sound</button>
<button data-cuelume-tap>Save</button>
