import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, heard, test } from './audio';

/*
 * Levels per cue rest on how cuelume works inside: it reads its volume as a cue plays, and
 * listens on the document while events are captured. A cuelume that changed either would leave
 * every cue at the layout's volume without a word, so this plays the real one, with the real
 * voice.js, on a page of its own, and reads the gain each cue is given.
 */
const PAGE = `<!doctype html>
<script type="importmap">{ "imports": { "cuelume": "/cuelume/index.js" } }</script>
<button id="tap" data-cuelume-tap>Tap</button>
<input id="type" data-cuelume-type />`;

type Levels = Record<string, number>;
type Sound = typeof import('../src/lib/voice.js') & { cuelume: typeof import('cuelume') };
declare global {
	interface Window {
		sound: Sound;
	}
}

const gainOf = async (page: Page, act: () => Promise<unknown>) => (await heard(page, act))[0];

async function gains(page: Page, levels: Levels) {
	await page.evaluate((levels) => window.sound.setVoice({ volume: 0.4, levels }), levels);
	return {
		tap: await gainOf(page, () => page.click('#tap')),
		type: await gainOf(page, () => page.press('#type', 'a')),
		error: await gainOf(page, () => page.evaluate(() => window.sound.play('error'))),
		press: await gainOf(page, () => page.evaluate(() => window.sound.press('error'))),
		direct: await gainOf(page, () => page.evaluate(() => window.sound.cuelume.play('error')))
	};
}

test('each cue plays at its own level', async ({ page }) => {
	await page.route('http://sound.test/**', (route) => {
		const { pathname } = new URL(route.request().url());
		if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: PAGE });
		const file = pathname.startsWith('/cuelume/')
			? pathname.replace('/cuelume/', 'node_modules/cuelume/dist/')
			: `src/lib${pathname}`;
		return route.fulfill({ contentType: 'text/javascript', body: readFileSync(file, 'utf8') });
	});
	await page.goto('http://sound.test/');
	await page.click('body');
	await page.evaluate(async () => {
		const [voice, cuelume] = await Promise.all([
			import('/voice.js' as string),
			import('/cuelume/index.js' as string)
		]);
		window.sound = { ...voice, cuelume };
		window.sound.bindControls();
		await cuelume.unlock();
	});

	const even = await gains(page, {});
	const own = await gains(page, { tap: 0.5, type: 0.25, error: 2 });
	expect(own.tap / even.tap).toBeCloseTo(0.5);
	expect(own.type / even.type).toBeCloseTo(0.25);
	expect(own.error / even.error).toBeCloseTo(2);
	expect(own.press / even.press).toBeCloseTo(2);
	// Played past voice.js, straight from cuelume, a cue keeps to the layout's volume.
	expect(own.direct / even.direct).toBeCloseTo(1);

	// Without levels cuelume's volume is its own: one set on it directly outlasts the cues.
	await page.evaluate(() => {
		window.sound.setVoice({ volume: 0.4 });
		window.sound.cuelume.setVolume(0.8);
	});
	for (let i = 0; i < 2; i++) {
		const tap = await gainOf(page, () => page.click('#tap'));
		expect(tap / even.tap).toBeCloseTo(2);
	}
});
