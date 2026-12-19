import { afterEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { add, create } from 'sv';
import own from '../../package.json' with { type: 'json' };
import addon from './sv.js';

/** @type {string[]} */
const made = [];
afterEach(() => made.splice(0).forEach((cwd) => rmSync(cwd, { recursive: true })));

/**
 * A new SvelteKit project, with some of its files replaced.
 * @param {Record<string, string>} [files]
 * @param {import('sv').LanguageType} [types]
 */
function project(files = {}, types = 'typescript') {
	const cwd = mkdtempSync(join(tmpdir(), 'cuelume-svelte-'));
	made.push(cwd);
	create({ cwd, name: 'app', template: 'minimal', types });
	for (const [file, content] of Object.entries(files)) {
		mkdirSync(dirname(join(cwd, file)), { recursive: true });
		writeFileSync(join(cwd, file), content);
	}
	return {
		/** @param {string} file */
		read: (file) => readFileSync(join(cwd, file), 'utf8'),
		run: (mute = true) =>
			add({ cwd, addons: { cuelume: addon }, options: { 'cuelume-svelte': { mute } } })
	};
}

const LAYOUT = 'src/routes/+layout.svelte';
const APP = 'src/app.html';
const flat = (/** @type {string} */ text) => text.replace(/\s+/g, ' ');

/** @param {string} text @param {string | RegExp} part */
const count = (text, part) => text.split(part).length - 1;

test.each(/** @type {const} */ (['typescript', 'checkjs', 'none']))(
	'a new project is set up whole (types: %s)',
	async (types) => {
		const { read, run } = project({}, types);
		const before = read(LAYOUT);
		await run();

		expect(JSON.parse(read('package.json')).devDependencies[own.name]).toBe(`^${own.version}`);
		const layout = read(LAYOUT);
		expect(layout).toContain(`import { InteractionSounds, sound } from 'cuelume-svelte';`);
		expect(count(layout, '<InteractionSounds volume={0.5} />')).toBe(1);
		expect(flat(layout)).toContain('aria-pressed={sound.enabled} onclick={sound.toggle}');
		// What was there stays.
		expect(before).toContain('favicon');
		expect(layout).toContain('<link rel="icon" href={favicon} />');
		expect(count(layout, '{@render children()}')).toBe(1);
		expect(count(layout, '$props()')).toBe(1);
	}
);

test('app.html gets the script the README gives, before the app starts', async () => {
	const { read, run } = project();
	await run();
	const readme = readFileSync(join(import.meta.dirname, '../../README.md'), 'utf8');
	const [, script] = /** @type {RegExpMatchArray} */ (readme.match(/```html\n([^]*?)```/));
	expect(script).toContain('dataset.sound');
	expect(flat(read(APP))).toContain(`${flat(script).trim()} %sveltekit.head%`);
});

test('an app.html that has the script already keeps just that one', async () => {
	const app = `<script>if (localStorage.sound) document.documentElement.dataset.sound = 'off';</script>
%sveltekit.head%`;
	const { read, run } = project({ [APP]: app });
	await run();
	expect(read(LAYOUT)).toContain('<InteractionSounds');
	expect(read(APP)).toBe(app);
});

test('without a mute button, only the sounds are mounted', async () => {
	const { read, run } = project();
	const app = read(APP);
	await run(false);
	expect(read(LAYOUT)).toContain(`import { InteractionSounds } from 'cuelume-svelte';`);
	expect(read(LAYOUT)).not.toContain('<button');
	expect(read(APP)).toBe(app);
});

test('a project without a root layout gets one that shows its pages', async () => {
	const { read, run } = project({ [LAYOUT]: '' });
	rmSync(join(made[0], LAYOUT));
	await run();
	expect(read(LAYOUT)).toContain('<InteractionSounds');
	expect(read(LAYOUT)).toMatch(/children[^]*\$props\(\)[^]*\{@render children\(\)\}/);
});

test('a second run changes nothing', async () => {
	const { read, run } = project();
	await run();
	const once = [LAYOUT, APP, 'package.json'].map(read);
	await run();
	expect([LAYOUT, APP, 'package.json'].map(read)).toEqual(once);
});

test.each(['InteractionSounds', 'Cuelume'])(
	'%s mounted in a section is left alone, not doubled',
	async (name) => {
		const mounted = `<script>import { ${name} } from 'cuelume-svelte';</script>\n<${name} />`;
		const { read, run } = project({ 'src/routes/(app)/+layout.svelte': mounted });
		const before = read(LAYOUT);
		await run();
		expect(read(LAYOUT)).toBe(before);
	}
);

test('only SvelteKit 3 is supported', async () => {
	const reasons = async (/** @type {boolean} */ isKit, /** @type {string} */ kit) => {
		/** @type {string[]} */
		const reasons = [];
		const workspace = {
			isKit,
			dependencyVersion: () => kit,
			unsupported: (/** @type {string} */ reason) => reasons.push(reason)
		};
		await addon.setup?.(/** @type {any} */ (workspace));
		return reasons;
	};
	expect(await reasons(true, '3.5.3')).toEqual([]);
	expect(await reasons(true, '2.50.0')).toEqual([expect.stringContaining('SvelteKit 3')]);
	expect(await reasons(false, '')).toEqual([expect.stringContaining('SvelteKit')]);
});
