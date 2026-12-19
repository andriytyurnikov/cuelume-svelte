/*
 * An app as its author would have it, for consumer.spec.ts: made by Svelte's CLI, with this package
 * as npm would give it, added by `sv add cuelume-svelte`. It lives outside the repo, so nothing it
 * lacks can be found here. On the way, it fails if
 *  - the add-on doesn't load or run from the published package alone,
 *  - the types aren't what types.ts says,
 *  - an example in the README or the skill doesn't type-check and build,
 *  - the production build has the checks of dev.js, or
 *  - an agent in the app wouldn't find the skill.
 */
import { $ } from 'bun';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const dir = join(tmpdir(), 'cuelume-svelte-consumer');
const app = join(dir, 'app');
const route = (path: string) => join(app, 'src/routes', path);

/** Runs a step, and shows what it printed only if it fails. */
async function step(name: string, command: ReturnType<typeof $>) {
	const { exitCode, stdout, stderr } = await command.quiet().nothrow();
	if (exitCode === 0) return stdout.toString();
	throw new Error(`${name} failed:\n${stdout}${stderr}`);
}

rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

await step(
	'Packing',
	$`bun run prepack && npm pack --ignore-scripts --pack-destination ${dir}`.cwd(root)
);
const [file] = [...new Bun.Glob('*.tgz').scanSync(dir)];
const tarball = join(dir, file);

// The CLI with only what it brings, as npx installs it.
for (const name of ['sv', '@sveltejs/sv-utils']) {
	cpSync(join(root, 'node_modules', name), join(dir, 'cli/node_modules', name), {
		recursive: true,
		dereference: true
	});
}
const sv = join(dir, 'cli/node_modules/sv/dist/bin.mjs');
await step(
	'sv create',
	$`node ${sv} create ${app} --template minimal --types ts --no-add-ons --no-install`
);

// The command the skill gives agents, so that stays true too: it must ask nothing.
const skill = await Bun.file(join(root, 'skills/cuelume-svelte/SKILL.md')).text();
// Only the installing is left out, as this version isn't on npm yet.
const [, flags] = skill.match(/^npx sv add (.+ --install npm .+)$/m)!;
await step(
	'sv add cuelume-svelte',
	$`node --import ${join(import.meta.dir, 'registry.js')} ${sv} add ${flags.replace('--install npm', '--no-install').split(' ')} < /dev/null`
		.cwd(app)
		.env({ ...process.env, PACKAGE: join(root, 'package.json'), TARBALL: tarball })
);

// The package from its tarball: the rest is as `npm install` leaves it.
const manifest = await Bun.file(join(app, 'package.json')).json();
if (!manifest.devDependencies['cuelume-svelte']) throw new Error('sv add did not add the package');
manifest.devDependencies['cuelume-svelte'] = `file:${tarball}`;
manifest.intent = { skills: ['cuelume-svelte'] };
await Bun.write(join(app, 'package.json'), JSON.stringify(manifest, null, '\t'));
await step('npm install', $`npm install --no-audit --no-fund`.cwd(app));

await Bun.write(route('+page.svelte'), '<button data-cuelume-tap>Save</button>\n');

// Each example is a page, a layout or a module of the app. One asks for this route by name, and
// SvelteKit's types know which routes an app has.
await Bun.write(route('docs/[id]/+page.svelte'), '<h1>A document</h1>\n');
let examples = 0;
for (const [doc, text] of [
	['readme', await Bun.file(join(root, 'README.md')).text()],
	['skill', skill]
]) {
	for (const [, language, code] of text.matchAll(/^```(svelte|js|ts)\n([^]*?)^```$/gm)) {
		const at = `${doc}-${++examples}`;
		if (language !== 'svelte') {
			await Bun.write(join(app, `src/lib/${at}.${language}`), code);
		} else if (code.includes('{@render children()}')) {
			await Bun.write(route(`${at}/+layout.svelte`), code);
			await Bun.write(route(`${at}/+page.svelte`), '<h1>Page</h1>\n');
		} else {
			await Bun.write(route(`${at}/+page.svelte`), code);
		}
	}
}
if (examples < 8) throw new Error(`Only ${examples} examples found in the docs`);
await Bun.write(join(app, 'src/lib/types.ts'), Bun.file(join(import.meta.dir, 'types.ts')));
await step(
	'Type-checking the docs’ examples and types.ts',
	$`npm run check -- --fail-on-warnings`.cwd(app)
);

// In markup, the attributes are checked on a component but not on an element, as the README says.
// Should Svelte start to, this fails, and the docs can promise more.
await Bun.write(
	join(app, 'src/lib/Button.svelte'),
	`<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	let attributes: HTMLButtonAttributes = $props();
</script>

<button {...attributes}>Save</button>
`
);
const markup = `<script lang="ts">
	import type { SoundName } from 'cuelume-svelte';
	import Button from './Button.svelte';
</script>

<Button data-cuelume-tap="success" />
<Button data-cuelume-tap="sucess" /> <!-- error -->
<Button data-cuelume-tap={false} /> <!-- error -->
<button data-cuelume-tap={'sucess' satisfies SoundName}>Save</button> <!-- error -->
<button data-cuelume-tap="sucess">Save</button>
`;
await Bun.write(join(app, 'src/lib/Markup.svelte'), markup);
const found = await $`npx svelte-check --tsconfig ./tsconfig.json --output machine`
	.cwd(app)
	.quiet()
	.nothrow()
	.text();
const wrong = [...found.matchAll(/ERROR "src\/lib\/Markup\.svelte" (\d+):/g)].map(
	([, line]) => +line
);
const expected = markup.split('\n').flatMap((line, i) => (line.includes('error') ? [i + 1] : []));
if (String(wrong) !== String(expected)) {
	throw new Error(`Errors in markup on lines ${wrong}, not ${expected}:\n${markup}\n${found}`);
}
rmSync(join(app, 'src/lib/Markup.svelte'));

// Apps skip the checking of libraries' own types, so an error in this package's would go unseen, and
// leave an `any`. Other libraries' errors are theirs.
await Bun.write(
	join(app, 'tsconfig.types.json'),
	JSON.stringify({
		extends: './tsconfig.json',
		compilerOptions: { skipLibCheck: false },
		include: ['src/lib/types.ts']
	})
);
const tsc = await $`npx tsc --pretty false -p tsconfig.types.json`
	.cwd(app)
	.quiet()
	.nothrow()
	.text();
const errors = tsc.split('\n').filter((line) => /^(src|node_modules\/cuelume-svelte)\//.test(line));
if (errors.length) throw new Error(`The published types have errors:\n${errors.join('\n')}`);

// For consumer.spec.ts: what dev.js tells of, and an old name that it doesn't.
await Bun.write(
	route('misspelt/+page.svelte'),
	`<script>
	let late = $state(false);
</script>

<button data-cuelume-tap="sucess" onclick={() => (late = true)}>Save</button>
<button data-cuelume-tap={false}>Quiet</button>
<button data-cuelume-tpa>Other</button>
<button data-cuelume-open="chime" data-cuelume-emphasis="loud">Old</button>
{#if late}
	{#each ['One', 'Two'] as name (name)}
		<p data-cuelume-theme="glass">{name}</p>
	{/each}
	<p data-cuelume-theme="glass">Three</p>
	{@html '<p data-cuelume-theme="steel">Four</p>'}
{/if}
`
);
await step('Building the app', $`npm run build`.cwd(app));
for await (const script of new Bun.Glob('**/*.js').scan(join(app, '.svelte-kit/output/client'))) {
	const text = await Bun.file(join(app, '.svelte-kit/output/client', script)).text();
	if (text.includes('there is no such')) throw new Error(`The build has dev.js in it: ${script}`);
}

const intent = join(root, 'node_modules/@tanstack/intent/dist/cli.mjs');
const loaded = await step(
	'Finding the skill',
	$`node ${intent} load cuelume-svelte#cuelume-svelte`.cwd(app)
);
if (!loaded.includes('# Interaction sounds with cuelume-svelte')) {
	throw new Error(`An agent would be given this for the skill:\n${loaded}`);
}

const preview = Bun.spawn(['npm', 'run', 'preview', '--', ...process.argv.slice(2)], {
	cwd: app,
	stdout: 'inherit',
	stderr: 'inherit'
});
process.exit(await preview.exited);
