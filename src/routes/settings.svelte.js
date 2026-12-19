/** What the demo's controls set on the layout's InteractionSounds. */
export const settings = $state({
	navigate: true,
	sync: true,
	/** @type {import('cuelume').ThemeName} */
	theme: 'default',
	volume: 0.5,
	/** @type {NonNullable<import('#lib').Voice['levels']>} */
	levels: {}
});
