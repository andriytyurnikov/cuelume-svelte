/*
 * `npx sv add cuelume-svelte`: an add-on for Svelte's CLI that installs this package and mounts it
 * in the root layout, with a mute button if wanted. It is the README's "Use", done for you.
 *
 * The CLI loads this from the package npm gives it, with none of the package's dependencies
 * installed. So it imports only what the CLI brings: `sv` and `@sveltejs/sv-utils`.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { color, isKit3, transforms } from '@sveltejs/sv-utils';
import { defineAddon, defineAddonOptions } from 'sv';
import own from 'cuelume-svelte/package.json' with { type: 'json' };

const MOUNT = '<InteractionSounds volume={0.5} />';
const BUTTON = '<button aria-pressed={sound.enabled} onclick={sound.toggle}>Sound</button>';

/** For the head of app.html: a page opens knowing it is muted, before the app starts. */
const MUTED = `<script>
			try {
				if (localStorage.getItem('sound') === 'off') document.documentElement.dataset.sound = 'off';
			} catch {
				// storage refused: sound stays on
			}
		</script>`;
const HEAD = '%sveltekit.head%';

/**
 * Whether some layout or page mounts the component already: two would each play a navigation.
 * @param {string} routes
 */
const mounted = (routes) =>
	existsSync(routes) &&
	readdirSync(routes, { recursive: true, encoding: 'utf8' }).some(
		(file) =>
			file.endsWith('.svelte') &&
			/<(InteractionSounds|Cuelume)\b/.test(readFileSync(join(routes, file), 'utf8'))
	);

const options = defineAddonOptions()
	.add('mute', {
		question: 'Add a button that mutes the sounds, and is remembered?',
		type: 'boolean',
		default: true
	})
	.build();

export default defineAddon({
	id: 'cuelume-svelte',
	name: 'Cuelume',
	shortDescription: 'interaction sounds',
	homepage: 'https://github.com/andriytyurnikov/cuelume-svelte',
	options,

	setup: ({ isKit, dependencyVersion, unsupported }) => {
		if (!isKit) unsupported('Requires SvelteKit');
		else if (!isKit3(dependencyVersion('@sveltejs/kit'))) {
			unsupported('Requires SvelteKit 3: npx sv migrate sveltekit-3');
		}
	},

	run: ({ sv, options, cwd, directory, language }) => {
		sv.devDependency(own.name, `^${own.version}`);
		if (mounted(join(cwd, directory.kitRoutes))) return;

		const layout = `${directory.kitRoutes}/+layout.svelte`;
		const isNew = !existsSync(join(cwd, layout));
		sv.file(
			layout,
			transforms.svelteScript({ language }, ({ ast, svelte, js }) => {
				const imports = options.mute ? ['InteractionSounds', 'sound'] : ['InteractionSounds'];
				js.imports.addNamed(ast.instance.content, { from: own.name, imports });
				if (isNew) svelte.addSlot(ast, { svelteVersion: '5', language });
				if (options.mute) svelte.addFragment(ast, BUTTON, { mode: 'prepend' });
				svelte.addFragment(ast, MOUNT, { mode: 'prepend' });
			})
		);

		if (!options.mute) return;
		sv.file(`${directory.src}/app.html`, (html) =>
			html.includes(HEAD) && !html.includes('dataset.sound')
				? html.replace(HEAD, () => `${MUTED}\n\t\t${HEAD}`)
				: false
		);
	},

	nextSteps: () => [
		`Navigations sound now. Mark the controls that should: ${color.command('<button data-cuelume-tap>')}`,
		`Which cue for what, and the rest: ${color.website('https://github.com/andriytyurnikov/cuelume-svelte#readme')}`,
		`The package has a skill for coding agents: ${color.command('npx @tanstack/intent@latest install')}`
	]
});
