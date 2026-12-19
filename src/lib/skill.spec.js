import { spawnSync } from 'bun';
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sounds } from 'cuelume';

/*
 * The skill is the docs an agent works from, in apps we never see, so it may not fall behind the
 * code. e2e/consumer.ts type-checks its examples; this checks that it leaves nothing out.
 */
const root = join(import.meta.dirname, '../..');
const read = (/** @type {string} */ file) => readFileSync(join(root, file), 'utf8');
const SKILL = read('skills/cuelume-svelte/SKILL.md');
const README = read('README.md');

/**
 * The names in the first column of the table under a heading.
 * @param {string} doc @param {string} heading
 */
function table(doc, heading) {
	const start = doc.indexOf(`${heading}\n`);
	expect(start).toBeGreaterThan(-1);
	const section = doc.slice(start + heading.length).split(/\n#/)[0];
	return [...section.matchAll(/^\| `(\w+)`/gm)].map(([, name]) => name);
}

test('is a valid skill', () => {
	const { exitCode, stdout, stderr } = spawnSync(
		['node', 'node_modules/@tanstack/intent/dist/cli.mjs', 'maintainer', 'validate', '--check'],
		{ cwd: root }
	);
	expect(exitCode, `${stdout}${stderr}`).toBe(0);
});

test('tells of every cue cuelume has', () => {
	expect(table(SKILL, '## Cues').sort()).toEqual([...sounds].sort());
});

test('tells of every prop, as the README does', () => {
	const [, props] = /** @type {RegExpMatchArray} */ (
		read('src/lib/InteractionSounds.svelte').match(/let \{(.+?)\} = \$props\(\)/)
	);
	const names = props.split(',').map((prop) => prop.split('=')[0].trim());
	expect(names).toContain('navigate');
	expect(table(SKILL, '## Props of `InteractionSounds`').sort()).toEqual(names.sort());
	expect(table(README, '### Props').sort()).toEqual(names);
});

test('tells of everything this package adds to cuelume', () => {
	const names = [...read('src/lib/index.js').matchAll(/^export \{(.+?)\} from '\.\//gm)]
		.flatMap(([, list]) => list.split(','))
		.map((name) => name.split(' as ').at(-1)?.trim());
	expect(names).toContain('sound');
	for (const name of names) {
		expect(README).toContain(`\`${name}`);
		// The component's other name would only be a second way to mount it twice.
		if (name !== 'Cuelume') expect(SKILL).toContain(`\`${name}`);
	}
});
