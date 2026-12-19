/*
 * How cues sound while a layout is up: cuelume's theme, its volume, and a level per cue.
 *
 * Cuelume has no level per cue, only one volume for the whole page, read at the moment a cue
 * plays. So a cue with a level of its own has the volume moved just before it and put back just
 * after: around play() and press(), and around the events cuelume's data attributes answer. A
 * cue without one is left to cuelume entirely.
 */
import * as cuelume from 'cuelume';

/**
 * @typedef {import('cuelume').SoundName} Cue
 * @typedef {{
 *   theme?: import('cuelume').ThemeName,
 *   volume?: number,
 *   levels?: Partial<Record<Cue, number>>
 * }} Voice levels multiply the volume, cue by cue; a cue left out plays at 1
 */

/** The latest to be set. @type {Voice} */
let voice = {};

/**
 * Cuelume's setVolume, remembered: levels multiply it.
 * @param {number} volume
 */
export function setVolume(volume) {
	if (Number.isFinite(volume)) voice.volume = Math.min(1, Math.max(0, volume));
	cuelume.setVolume(volume);
}

/**
 * Only the latest voice is undone: an old layout held up by its outro can unmount after the new
 * one has mounted, and must not undo what the new one chose.
 * @param {Voice} [next]
 * @returns {() => void} back to cuelume's own, unless someone has set a voice since
 */
export function setVoice(next = {}) {
	const mine = (voice = { ...next });
	cuelume.setTheme(mine.theme ?? 'default');
	setVolume(mine.volume ?? 1);
	return () => {
		if (voice === mine) setVoice();
	};
}

/** Whether the volume is away from the layout's, for the cue about to play. */
let moved = false;

/** @param {Cue} [cue] */
function moveVolume(cue) {
	restoreVolume();
	const level = (cue && voice.levels?.[cue]) ?? 1;
	if (level === 1) return;
	moved = true;
	cuelume.setVolume((voice.volume ?? 1) * level);
}

function restoreVolume() {
	if (!moved) return;
	moved = false;
	cuelume.setVolume(voice.volume ?? 1);
}

/**
 * Cuelume's play, at the cue's level. The type is cuelume's too, with the names it deprecated:
 * those play, but have no level.
 * @type {typeof cuelume.play}
 */
export const play = (/** @type {any} */ cue = 'tap', /** @type {any} */ options) => {
	moveVolume(cue);
	cuelume.play(cue, options);
	restoreVolume();
};

/**
 * Cuelume's press, at the cue's level. Its release needs nothing: it sounds like its press.
 * @type {typeof cuelume.press}
 */
export const press = (cue = 'tap', options) => {
	moveVolume(cue);
	cuelume.press(cue, options);
	restoreVolume();
};

/** The cues cuelume plays for a click, in the order it looks for their attributes. */
const CLICKS = /** @type {Cue[]} */ (['tap', 'select', 'toggle', 'open', 'close', 'navigate']);

/** @param {Cue} cue */
const attribute = (cue) => `data-cuelume-${cue}`;

/**
 * The cue cuelume is about to play for an event, if any. An attribute can name another cue than
 * its own: data-cuelume-tap="success".
 * @param {Pick<Event, 'type' | 'target'>} event
 * @returns {Cue | undefined}
 */
export function cueOf({ type, target }) {
	const cues = /** @type {Cue[]} */ (
		type === 'keydown' ? ['type'] : type === 'change' ? ['select'] : CLICKS
	);
	const control = /** @type {Element | null} */ (target)?.closest?.(
		cues.map((cue) => `[${attribute(cue)}]`).join()
	);
	const cue = control && cues.find((cue) => control.hasAttribute(attribute(cue)));
	if (!cue) return undefined;
	const named = /** @type {Cue} */ (control.getAttribute(attribute(cue)));
	return cuelume.sounds.includes(named) ? named : cue;
}

/**
 * Cuelume's bind for the whole document, each control at its cue's level. Cuelume listens on the
 * document while events are captured: the window hears them before it, and a listener added to
 * the document after its own hears them next.
 * @returns {() => void} unbinds
 */
export function bindControls() {
	const unbind = cuelume.bind();
	const listening = new AbortController();
	const options = { capture: true, signal: listening.signal };
	for (const type of ['pointerdown', 'click', 'change', 'keydown']) {
		window.addEventListener(type, (event) => moveVolume(cueOf(event)), options);
		document.addEventListener(type, restoreVolume, options);
	}
	return () => {
		listening.abort();
		unbind();
	};
}
