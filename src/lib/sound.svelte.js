/*
 * The visitor's sound preference, kept for cuelume, which stores nothing itself.
 *
 * Sound is on until the visitor mutes it, or off until they turn it on where the layout starts
 * muted. The choice lives in localStorage under `sound` ('off' when muted, 'on' only where that
 * isn't the start) and on <html data-sound="off">, which an app's app.html can also set
 * before the first paint (README), so a muted toggle never flashes its "on" state. Turning
 * sound on starts audio inside that same click, as browsers require, and answers with the
 * toggle cue; muting is silent at once.
 */
import { setEnabled, unlock } from 'cuelume';
import { play } from './voice.js';

const KEY = 'sound';

let enabled = $state(true);

/** Whether a visitor who hasn't chosen hears nothing: the layout's `startMuted`. */
let startMuted = false;

/** @param {boolean} value */
function apply(value) {
	enabled = value;
	setEnabled(value);
	if (value) delete document.documentElement.dataset.sound;
	else document.documentElement.dataset.sound = 'off';
}

export const sound = {
	/** Whether cues may sound. */
	get enabled() {
		return enabled;
	},

	/**
	 * Read the stored choice. Call in the browser, on mount.
	 * @param {boolean} [muted] how to start without one: as last time, if left out
	 */
	restore(muted = startMuted) {
		startMuted = muted;
		let stored = null;
		try {
			stored = localStorage.getItem(KEY);
		} catch {
			// storage refused (private mode, a sandboxed frame): keep the default
		}
		apply(stored === 'on' || (stored !== 'off' && !startMuted));
	},

	/**
	 * Take up a choice made in another tab: a listener for the window's `storage` event, which
	 * browsers send to every tab of the site but the one that wrote. Its key is null when the
	 * whole storage was cleared.
	 * @param {StorageEvent} event
	 */
	follow({ key }) {
		if (key !== KEY && key !== null) return;
		sound.restore();
		sound.warm();
	},

	/** Flip the choice and remember it. Call from the click that asks for it. */
	toggle() {
		const value = !enabled;
		apply(value);
		try {
			if (value && !startMuted) localStorage.removeItem(KEY);
			else localStorage.setItem(KEY, value ? 'on' : 'off');
		} catch {
			// not remembered, but applied for this visit
		}
		if (value) {
			void unlock();
			play('toggle');
		}
	},

	/**
	 * Start audio from inside a gesture whose cue plays later, after an await (a clipboard
	 * write, a request): cuelume would otherwise drop a first cue played off the gesture.
	 */
	prime() {
		if (enabled) void unlock();
	},

	/**
	 * Get audio ready while the page is idle, so the first cue costs its gesture nothing. Chrome
	 * blocks the main thread for about 140 ms creating a browser's first AudioContext while it
	 * starts its audio service, and the first cue (a navigation's, inside the click) paid that.
	 * Before the visitor's first gesture a throwaway context starts the service (cuelume may not
	 * start its own yet); after one, cuelume starts its own and builds its output, room and noise,
	 * which the first cue would otherwise build. Repeat calls cost nothing.
	 */
	warm() {
		if (!enabled) return;
		if (navigator.userActivation?.hasBeenActive === false) {
			try {
				void new AudioContext().close();
			} catch {
				// no Web Audio: cues are silent anyway
			}
		}
		void unlock();
	}
};
