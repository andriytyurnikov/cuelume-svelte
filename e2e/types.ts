/*
 * What TypeScript should make of the published package. consumer.ts puts this in its app and
 * type-checks it: an error that stops being one fails there too, as when a type turns into `any`.
 */
import { InteractionSounds, navigationCue, play, press, sound } from 'cuelume-svelte';
import type {
	CuelumeAttributes,
	InteractionSoundsProps,
	Navigate,
	PlayOptions,
	SoundName,
	ThemeName,
	Voice
} from 'cuelume-svelte';
import type { ComponentProps } from 'svelte';
import type { HTMLButtonAttributes, SVGAttributes } from 'svelte/elements';

// The props, by name and from the component.
export const props: InteractionSoundsProps = {
	navigate: (navigation) => navigation.to && { emphasis: 'subtle', direction: 'back' },
	sync: false,
	startMuted: true,
	theme: 'mech' satisfies ThemeName,
	volume: 0.5,
	levels: { navigate: 0.5, error: 1.5 }
};
export const same: ComponentProps<typeof InteractionSounds> = props;
export const voice: Voice = { levels: props.levels };
// @ts-expect-error no such theme
export const theme: ComponentProps<typeof InteractionSounds> = { theme: 'glass' };
// @ts-expect-error no such cue
export const levels: InteractionSoundsProps = { levels: { hover: 1 } };
// @ts-expect-error no such prop
export const prop: ComponentProps<typeof InteractionSounds> = { loudness: 1 };

// A navigate function of one's own.
export const navigate: Navigate = (navigation) => {
	const cue = navigationCue(navigation);
	// @ts-expect-error it may be null
	void cue.direction;
	// @ts-expect-error no such property
	void navigation.destination;
	return cue && { ...cue, emphasis: 'strong' };
};

// Cues from code.
const cue: SoundName = 'success';
const options: PlayOptions = { emphasis: 'subtle' };
play(cue, options);
press('tap');
// @ts-expect-error no such cue
play('sucess');
// @ts-expect-error no such emphasis
play('success', { emphasis: 'loud' });

// The mute is read, and changed only by toggle.
export const enabled: boolean = sound.enabled;
sound.toggle();
// @ts-expect-error read only
sound.enabled = false;

// The attributes, as on any element in markup or on a component that takes a button's.
export const button: HTMLButtonAttributes = {
	'data-cuelume-tap': true,
	'data-cuelume-open': '',
	'data-cuelume-select': enabled ? 'success' : undefined,
	'data-cuelume-emphasis': 'subtle',
	'data-cuelume-theme': 'bubble'
} satisfies CuelumeAttributes;
export const graphic: SVGAttributes<SVGElement> = { 'data-cuelume-tap': 'open' };
// @ts-expect-error no such cue
export const typo: HTMLButtonAttributes = { 'data-cuelume-tap': 'sucess' };
// @ts-expect-error it would still sound
export const off: HTMLButtonAttributes = { 'data-cuelume-tap': false };
// @ts-expect-error no such emphasis
export const emphasis: SVGAttributes<SVGElement> = { 'data-cuelume-emphasis': 'loud' };
// Other data attributes are still anything, cuelume's deprecated ones among them.
export const other: HTMLButtonAttributes = { 'data-id': 1, 'data-cuelume-hover': 'tap' };
