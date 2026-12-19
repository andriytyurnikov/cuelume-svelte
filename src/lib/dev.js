/*
 * While an app is developed, the browser's console tells of cuelume's attributes that are misspelt.
 * Nothing else would: Svelte type-checks no data-* attribute on an element, and cuelume plays on
 * without a word, the attribute's own cue for a name it doesn't know. InteractionSounds starts this
 * only in development, so a production build has none of it.
 */
import { sounds, themes } from 'cuelume';

const PREFIX = 'data-cuelume-';

/** The cue each attribute plays by itself, cuelume's deprecated ones last. */
const OWN = /** @type {Record<string, string>} */ ({
	tap: 'tap',
	type: 'type',
	select: 'select',
	toggle: 'toggle',
	open: 'open',
	close: 'close',
	navigate: 'navigate',
	hover: 'select',
	press: 'tap',
	release: 'tap'
});

/** Names that cuelume deprecated, and still plays. */
const OLD = 'chime sparkle droplet bloom whisper tick press release page pulse scan arrival'.split(
	' '
);
const EMPHASES = ['subtle', 'normal', 'strong'];

/**
 * What is wrong with one of cuelume's attributes, if anything.
 * @param {string} name
 * @param {string} value
 * @returns {string | undefined}
 */
export function problem(name, value) {
	const kind = name.slice(PREFIX.length);
	const given = `${name}="${value}"`;
	if (kind === 'emphasis' || kind === 'theme') {
		const names = /** @type {readonly string[]} */ (kind === 'theme' ? themes : EMPHASES);
		if (names.includes(value)) return undefined;
		return `${given}: there is no such ${kind}. There are ${names.join(', ')}.`;
	}
	if (!Object.hasOwn(OWN, kind)) {
		const names = [...Object.keys(OWN).slice(0, 7), 'emphasis', 'theme'];
		return `${name}: there is no such attribute. There are ${PREFIX}${names.join(`, ${PREFIX}`)}.`;
	}
	if (value === 'false') return `${given}: this still sounds. Give it undefined to turn it off.`;
	// Svelte writes {true} out as "true", which plays the attribute's own cue, as meant.
	const names = /** @type {readonly string[]} */ (sounds);
	if (['', 'true', ...names, ...OLD].includes(value)) return undefined;
	return `${given}: there is no such cue, so this plays ${OWN[kind]}. There are ${names.join(', ')}.`;
}

/**
 * Where an element is written, if known: `src/routes/+page.svelte:5 `. Svelte keeps this on the
 * elements it makes, in development, for its own tools. Others, as in app.html, don't have it.
 * @param {Element & { __svelte_meta?: { loc?: { file: string, line: number } } | null }} element
 */
function position({ __svelte_meta: meta }) {
	return meta?.loc ? `${meta.loc.file}:${meta.loc.line} ` : '';
}

/** Each warning is given once, however many elements a line makes. @type {Set<string>} */
const told = new Set();

/** @param {Element} element */
function check(element) {
	for (const { name, value } of element.attributes) {
		const found = name.startsWith(PREFIX) && problem(name, value);
		if (!found) continue;
		const warning = `[cuelume-svelte] ${position(element)}${found}`;
		if (told.has(warning)) continue;
		told.add(warning);
		console.warn(warning, element);
	}
}

/** @param {Node} node */
function checkAll(node) {
	if (!(node instanceof Element)) return;
	check(node);
	node.querySelectorAll('*').forEach(check);
}

/**
 * Checks the document, and what is added to it or changed later.
 * @returns {() => void} stops
 */
export function watchAttributes() {
	const observer = new MutationObserver((changes) => {
		for (const { type, target, addedNodes } of changes) {
			if (type === 'attributes') check(/** @type {Element} */ (target));
			else addedNodes.forEach(checkAll);
		}
	});
	observer.observe(document, { subtree: true, childList: true, attributes: true });
	checkAll(document.documentElement);
	return () => observer.disconnect();
}
