/*
 * Cuelume's interaction sounds for SvelteKit: everything cuelume exports, and what it leaves to
 * the app. Import from here, not from cuelume beside it, so cues keep to the layout's levels.
 */
export * from 'cuelume';
// Cuelume is the component's other name.
export { default as InteractionSounds, default as Cuelume } from './InteractionSounds.svelte';
export { navigationCue } from './navigation.js';
export { sound } from './sound.svelte.js';
// Cuelume's own, keeping to the layout's levels: these take the place of the ones above.
export { play, press, setVolume } from './voice.js';

/** @typedef {import('./voice.js').Voice} Voice */
/** @typedef {import('./types.js').Navigate} Navigate */
/** @typedef {import('./types.js').InteractionSoundsProps} InteractionSoundsProps */
/** @typedef {import('./types.js').CuelumeAttributes} CuelumeAttributes */
