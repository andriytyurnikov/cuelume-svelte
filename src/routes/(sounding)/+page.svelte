<script>
	import { play, sounds, themes } from '#lib';
	import { settings } from '../settings.svelte.js';
</script>

<h1>Cues</h1>

<fieldset>
	<legend>The layout</legend>
	<label>
		Theme
		<select bind:value={settings.theme}>
			{#each themes as theme (theme)}
				<option>{theme}</option>
			{/each}
		</select>
	</label>
	<label>
		Volume
		<input type="range" min="0" max="1" step="0.05" bind:value={settings.volume} />
	</label>
	<label><input type="checkbox" bind:checked={settings.navigate} /> Navigations sound</label>
	<label><input type="checkbox" bind:checked={settings.sync} /> Follow other tabs</label>
</fieldset>

<fieldset>
	<legend>Bound by attributes</legend>
	<button data-cuelume-tap>Save</button>
	<label>Name <input data-cuelume-type /></label>
</fieldset>

<fieldset>
	<legend>Played from code, each at its level</legend>
	{#each sounds as cue (cue)}
		<div>
			<button onclick={() => play(cue)}>{cue}</button>
			<input
				type="range"
				min="0"
				max="2"
				step="0.25"
				aria-label="Level of {cue}"
				bind:value={() => settings.levels[cue] ?? 1, (level) => (settings.levels[cue] = level)}
			/>
			{settings.levels[cue] ?? 1}
		</div>
	{/each}
</fieldset>

<style>
	fieldset {
		display: grid;
		gap: 0.5rem;
		justify-items: start;
		margin-block: 1rem;
	}

	div {
		display: flex;
		gap: 0.5rem;
	}

	div button {
		width: 6rem;
	}
</style>
