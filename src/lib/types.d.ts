/*
 * The types that JSDoc can't give: docs for each prop, and cuelume's attributes, which are added to
 * Svelte's own. index.js names them, so an app has them all once it imports the package anywhere.
 */
import type { BeforeNavigate } from '$app/navigation';
import type { Emphasis, PlayOptions, SoundName, ThemeName } from 'cuelume';

/** From a navigation to the options of its cue, or `null` to keep it silent. */
export type Navigate = (navigation: BeforeNavigate) => PlayOptions | null;

export interface InteractionSoundsProps {
	/**
	 * Plays `navigate` on client-side navigations. `false` turns it off. A function gets the
	 * navigation and returns the cue's options, or `null`: `navigationCue` is a start for one.
	 * @default true
	 */
	navigate?: boolean | Navigate;
	/** Takes up a mute made in another tab of the site. @default true */
	sync?: boolean;
	/**
	 * Keeps the site silent until the visitor turns sound on, which is then remembered. Give them a
	 * button that calls `sound.toggle`: nothing else turns it on.
	 * @default false
	 */
	startMuted?: boolean;
	/** The material of every cue. An element's `data-cuelume-theme` still wins. @default 'default' */
	theme?: ThemeName;
	/** From 0 to 1, for every cue. @default 1 */
	volume?: number;
	/**
	 * Multiplies the volume cue by cue: `{ navigate: 0.5, error: 1.5 }`. The product is at most 1, so
	 * leave room in `volume` for a level above 1.
	 */
	levels?: Partial<Record<SoundName, number>>;
}

/**
 * Nothing for the attribute's own cue, or the name of another. Use `undefined` to turn one off, not
 * `false`: Svelte writes that out as `"false"`, and the control still sounds.
 */
type CueAttribute = SoundName | '' | true | null | undefined;

/**
 * The attributes that make a control sound. Svelte's types for elements have them, which types the
 * components that pass attributes on. On an element itself, Svelte checks no `data-*` attribute:
 * `dev.js` does, in the browser.
 */
export interface CuelumeAttributes {
	/** Plays `tap` on a click. */
	'data-cuelume-tap'?: CueAttribute;
	/** Plays `type` for each key that edits the field's text. */
	'data-cuelume-type'?: CueAttribute;
	/** Plays `select` when a native select or input changes, or on a click elsewhere. */
	'data-cuelume-select'?: CueAttribute;
	/** Plays `toggle` on a click. */
	'data-cuelume-toggle'?: CueAttribute;
	/** Plays `open` on a click. */
	'data-cuelume-open'?: CueAttribute;
	/** Plays `close` on a click. */
	'data-cuelume-close'?: CueAttribute;
	/** Plays `navigate` on a click. Links between pages sound without it. */
	'data-cuelume-navigate'?: CueAttribute;
	/** How much the action matters, for this element and those inside it. */
	'data-cuelume-emphasis'?: Emphasis | null | undefined;
	/** The theme of this element and those inside it. */
	'data-cuelume-theme'?: ThemeName | null | undefined;
}

declare module 'svelte/elements' {
	interface HTMLAttributes<T extends EventTarget> extends CuelumeAttributes {}
	interface SVGAttributes<T extends EventTarget> extends CuelumeAttributes {}
}
