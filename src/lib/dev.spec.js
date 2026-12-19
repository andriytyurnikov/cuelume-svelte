import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { sounds, themes } from 'cuelume';
import { problem } from './dev.js';

const CUES = ['tap', 'type', 'select', 'toggle', 'open', 'close', 'navigate'];

test('what cuelume knows is no problem', () => {
	for (const cue of [...CUES, 'hover', 'press', 'release']) {
		for (const value of ['', 'true', ...sounds]) {
			expect(problem(`data-cuelume-${cue}`, value)).toBeUndefined();
		}
	}
	for (const theme of themes) expect(problem('data-cuelume-theme', theme)).toBeUndefined();
	for (const emphasis of ['subtle', 'normal', 'strong']) {
		expect(problem('data-cuelume-emphasis', emphasis)).toBeUndefined();
	}
});

test('nor are the names cuelume deprecated, and still plays', () => {
	// Cuelume doesn't export these, so they are read from its source.
	const recipes = new URL('../../node_modules/cuelume/dist/sounds/recipes.js', import.meta.url);
	const [, aliases] = /** @type {RegExpMatchArray} */ (
		readFileSync(recipes, 'utf8').match(/const ALIASES = \{([^}]*)\}/)
	);
	const names = [...aliases.matchAll(/(\w+):/g)].map(([, name]) => name);
	expect(names).toContain('chime');
	for (const name of names) expect(problem('data-cuelume-tap', name)).toBeUndefined();
});

test('a misspelt cue is told with the cue that plays instead', () => {
	expect(problem('data-cuelume-open', 'sucess')).toMatch(/="sucess".* plays open\..* success,/);
	expect(problem('data-cuelume-tap', 'Success')).toContain('no such cue');
	expect(problem('data-cuelume-tap', 'toString')).toContain('no such cue');
});

test('false is told to leave the control sounding', () => {
	expect(problem('data-cuelume-tap', 'false')).toContain('undefined');
});

test('a misspelt attribute, theme or emphasis is told', () => {
	expect(problem('data-cuelume-tpa', '')).toContain('data-cuelume-tap,');
	expect(problem('data-cuelume-constructor', '')).toContain('no such attribute');
	expect(problem('data-cuelume-theme', 'glass')).toContain('bubble');
	expect(problem('data-cuelume-emphasis', 'loud')).toContain('subtle');
});
