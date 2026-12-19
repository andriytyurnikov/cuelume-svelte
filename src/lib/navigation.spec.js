import { describe, expect, it } from 'bun:test';
import { navigationCue } from './navigation.js';

/** @param {string} path */
const at = (path) => ({ url: new URL(`https://example.com${path}`) });

/** @param {Partial<import('./navigation.js').Move>} navigation */
const cue = (navigation) =>
	navigationCue({
		type: 'link',
		from: at('/'),
		to: at('/garage'),
		willUnload: false,
		...navigation
	});

describe('navigationCue', () => {
	it('plays forward for a link, a goto and a browser forward', () => {
		expect(cue({ type: 'link' })).toEqual({ direction: 'forward' });
		expect(cue({ type: 'goto' })).toEqual({ direction: 'forward' });
		expect(cue({ type: 'popstate', delta: 1 })).toEqual({ direction: 'forward' });
	});

	it('plays back for a browser back', () => {
		expect(cue({ type: 'popstate', delta: -1 })).toEqual({ direction: 'back' });
		expect(cue({ type: 'popstate', delta: -3 })).toEqual({ direction: 'back' });
	});

	it('stays silent when the document unloads or there is nowhere to go', () => {
		expect(cue({ willUnload: true })).toBeNull();
		expect(cue({ type: 'leave', to: null })).toBeNull();
		expect(cue({ to: null })).toBeNull();
	});

	it('leaves form submissions to their button', () => {
		expect(cue({ type: 'form' })).toBeNull();
	});

	it('stays silent on a move to the page already open, but not on a new query', () => {
		expect(cue({ from: at('/garage'), to: at('/garage') })).toBeNull();
		expect(cue({ from: at('/garage'), to: at('/garage#rows') })).toBeNull();
		expect(cue({ from: at('/search?q=a'), to: at('/search?q=b') })).toEqual({
			direction: 'forward'
		});
	});

	it('stays silent on a shallow goto, but not on the way back to one from another page', () => {
		expect(cue({ type: 'goto', shallow: true })).toBeNull();
		expect(cue({ type: 'popstate', shallow: true, delta: -1 })).toEqual({ direction: 'back' });
	});

	it('plays for the first move, when there is no page to come from', () => {
		expect(cue({ from: null })).toEqual({ direction: 'forward' });
	});
});
