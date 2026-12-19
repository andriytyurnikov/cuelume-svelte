import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';

declare global {
	interface Window {
		/** Every gain set on the page's audio since `played` began: none when nothing has played. */
		gains: number[];
		/** The audio the page has made: cuelume's, and the one InteractionSounds warms up with. */
		audio: AudioContext[];
	}
}

/**
 * Pages whose cues can be read. Cuelume puts audio to sleep after a second without a cue, and
 * the next cue then sounds a moment late, or never if waking takes long: a test would miss it,
 * or take it for silence. Here audio stays awake, so once it runs a cue sounds at once.
 */
export const test = base.extend<{ context: BrowserContext }>({
	context: async ({ context }, use) => {
		await context.addInitScript(() => {
			window.gains = [];
			const value = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value')!;
			Object.defineProperty(AudioParam.prototype, 'value', {
				...value,
				set(gain) {
					window.gains.push(gain);
					value.set!.call(this, gain);
				}
			});
			window.audio = [];
			window.AudioContext = class extends AudioContext {
				constructor(options?: AudioContextOptions) {
					super(options);
					window.audio.push(this);
				}
				suspend() {
					return Promise.resolve();
				}
			};
		});
		await use(context);
	}
});

/**
 * The gains of what `act` plays, the cue's own first: its loudness times the volume. None is
 * silence, but only once something has been `heard`, so that audio is known to run.
 */
export async function played(page: Page, act: () => Promise<unknown>) {
	await page.evaluate(() => (window.gains = []));
	await act();
	return page.evaluate(() => window.gains);
}

/**
 * Acts until a cue sounds: the app may not have started yet, nor audio. Audio has to be running
 * beforehand, as building cuelume's output sets gains too, and starting takes a while on some
 * machines. It never starts in Firefox on a machine without a sound device.
 */
export async function heard(page: Page, act: () => Promise<unknown>) {
	let gains: number[] = [];
	await expect(async () => {
		const running = await page.evaluate(() =>
			window.audio.some(({ state }) => state === 'running')
		);
		gains = await played(page, act);
		expect(running, 'audio is running').toBe(true);
		expect(gains).not.toEqual([]);
	}).toPass();
	return gains;
}

export { expect };
