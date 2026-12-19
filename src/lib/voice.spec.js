import { beforeEach, describe, expect, it, vi } from 'bun:test';

const engine = vi.hoisted(() => ({
	theme: 'unset',
	volume: -1,
	/** @type {[string, number, unknown][]} */
	played: []
}));
vi.mock('cuelume', () => ({
	sounds: ['tap', 'type', 'select', 'toggle', 'open', 'close', 'navigate', 'success', 'error'],
	bind: () => () => {},
	setTheme: (/** @type {string} */ theme) => (engine.theme = theme),
	setVolume: (/** @type {number} */ volume) => (engine.volume = volume),
	play: (/** @type {string} */ cue, /** @type {unknown} */ options) =>
		engine.played.push([cue, engine.volume, options]),
	press: (/** @type {string} */ cue, /** @type {unknown} */ options) =>
		engine.played.push([`${cue} pressed`, engine.volume, options])
}));

import { setVolume as setCuelumeVolume } from 'cuelume';
import { cueOf, play, press, setVoice, setVolume } from './voice.js';

const heard = () => ({ theme: engine.theme, volume: engine.volume });

beforeEach(() => {
	setVoice();
	Object.assign(engine, { theme: 'unset', volume: -1, played: [] });
});

describe('setVoice', () => {
	it('sets both, and cuelume’s own when left out', () => {
		setVoice({ theme: 'press', volume: 0.5 });
		expect(heard()).toEqual({ theme: 'press', volume: 0.5 });
		setVoice();
		expect(heard()).toEqual({ theme: 'default', volume: 1 });
	});

	it('puts cuelume’s own back, levels included', () => {
		const undo = setVoice({ theme: 'press', volume: 0.5, levels: { tap: 0.5 } });
		undo();
		expect(heard()).toEqual({ theme: 'default', volume: 1 });
		play('tap');
		expect(engine.played).toEqual([['tap', 1, undefined]]);
	});

	it('leaves a newer choice alone when an older one is undone late', () => {
		const old = setVoice({ theme: 'press', volume: 0.5 });
		const undo = setVoice({ theme: 'mech', volume: 0.8 });
		old();
		expect(heard()).toEqual({ theme: 'mech', volume: 0.8 });
		undo();
		expect(heard()).toEqual({ theme: 'default', volume: 1 });
	});
});

describe('play', () => {
	it('plays a cue at its level of the volume, then puts the volume back', () => {
		setVoice({ volume: 0.5, levels: { error: 1.5, type: 0 } });
		const options = { emphasis: /** @type {const} */ ('subtle') };
		play('error', options);
		play('type');
		play('success');
		play();
		expect(engine.played).toEqual([
			['error', 0.75, options],
			['type', 0, undefined],
			['success', 0.5, undefined],
			['tap', 0.5, undefined]
		]);
		expect(engine.volume).toBe(0.5);
	});
});

describe('press', () => {
	it('keeps to the level too', () => {
		setVoice({ volume: 0.5, levels: { tap: 0.5 } });
		press('tap', { theme: 'press' });
		expect(engine.played).toEqual([['tap pressed', 0.25, { theme: 'press' }]]);
		expect(engine.volume).toBe(0.5);
	});
});

describe('setVolume', () => {
	it('moves the volume the levels multiply, within cuelume’s range', () => {
		setVoice({ volume: 0.2, levels: { tap: 0.5 } });
		setVolume(0.8);
		play('tap');
		setVolume(7);
		play('tap');
		setVolume(NaN);
		play('tap');
		expect(engine.played.map(([, volume]) => volume)).toEqual([0.4, 0.5, 0.5]);
	});

	it('called on cuelume itself, stands as long as cues have no level', () => {
		setVoice({ volume: 0.2 });
		setCuelumeVolume(0.7);
		play('tap');
		press('select');
		expect(engine.played.map(([, volume]) => volume)).toEqual([0.7, 0.7]);
		expect(engine.volume).toBe(0.7);
	});
});

describe('the package', () => {
	it('exports all of cuelume, with its signatures', () => {
		// Nothing runs here: `bun run check` fails if an export is missing or no longer fits.
		const ours = /** @type {typeof import('./index.js')} */ ({});
		/** @type {typeof import('cuelume')} */
		const cuelume = ours;
		expect(cuelume).toBeDefined();
	});
});

describe('cueOf', () => {
	/** @param {Record<string, string>} attributes */
	const control = (attributes) => {
		const element = {
			hasAttribute: (/** @type {string} */ name) => name in attributes,
			getAttribute: (/** @type {string} */ name) => attributes[name] ?? null,
			closest: (/** @type {string} */ selector) =>
				selector.split(',').some((part) => part.slice(1, -1) in attributes) ? element : null
		};
		return /** @type {Element} */ (/** @type {unknown} */ (element));
	};
	/** @type {(type: string, attributes: Record<string, string>) => string | undefined} */
	const cue = (type, attributes) => cueOf({ type, target: control(attributes) });

	it('reads the cue from the control', () => {
		expect(cue('click', { 'data-cuelume-close': '' })).toBe('close');
		expect(cue('pointerdown', { 'data-cuelume-tap': '' })).toBe('tap');
		expect(cue('change', { 'data-cuelume-select': '' })).toBe('select');
		expect(cue('keydown', { 'data-cuelume-type': '' })).toBe('type');
	});

	it('follows an attribute that names another cue, and ignores an unknown name', () => {
		expect(cue('click', { 'data-cuelume-tap': 'success' })).toBe('success');
		expect(cue('click', { 'data-cuelume-tap': 'nonsense' })).toBe('tap');
	});

	it('has none where cuelume plays nothing', () => {
		expect(cue('click', {})).toBeUndefined();
		expect(cue('click', { 'data-cuelume-type': '' })).toBeUndefined();
		expect(cue('keydown', { 'data-cuelume-tap': '' })).toBeUndefined();
		expect(cueOf({ type: 'click', target: null })).toBeUndefined();
	});
});
