import { CONSUMER, CONSUMER_DEV } from '../playwright.config';
import type { Page } from '@playwright/test';
import { expect, heard, played, test } from './audio';

/* The app consumer.ts makes: what `sv add cuelume-svelte` leaves, in a browser. */
test.use({ baseURL: CONSUMER });

test('an app set up by the CLI sounds, and can be muted', async ({ page }) => {
	const save = () => page.getByRole('button', { name: 'Save' }).click();
	const sound = page.getByRole('button', { name: 'Sound' });
	await page.goto('/', { waitUntil: 'networkidle' });
	await heard(page, save);

	await sound.click();
	await expect(sound).toHaveAttribute('aria-pressed', 'false');
	expect(await played(page, save)).toEqual([]);

	// app.html says so itself: the app's own scripts never arrive here.
	await page.route('**/_app/**', (route) => route.abort());
	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-sound', 'off');
});

/** What the console tells of cuelume's attributes: the part before the first colon. */
function warnings(page: Page) {
	const told: string[] = [];
	page.on('console', (message) => {
		const [, what] = message.text().match(/^\[cuelume-svelte\] (.+?): /) ?? [];
		if (what) told.push(what);
	});
	return told;
}

test('in development, the console tells of misspelt attributes', async ({ page }) => {
	const told = warnings(page);
	await page.goto(`${CONSUMER_DEV}/misspelt`, { waitUntil: 'networkidle' });
	// The dev server may load the page twice, the first time it is asked for.
	await expect
		.poll(() => [...new Set(told)].sort())
		.toEqual([
			'data-cuelume-emphasis="loud"',
			'data-cuelume-tap="false"',
			'data-cuelume-tap="sucess"',
			'data-cuelume-tpa'
		]);

	// What comes later is checked too, and told of once.
	told.length = 0;
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByText('Two')).toBeVisible();
	await expect.poll(() => told).toEqual(['data-cuelume-theme="glass"']);
});

test('in production, the console says nothing of them', async ({ page }) => {
	const told = warnings(page);
	await page.goto('/misspelt', { waitUntil: 'networkidle' });
	await heard(page, () => page.getByRole('button', { name: 'Save' }).click());
	await expect(page.getByText('Two')).toBeVisible();
	expect(told).toEqual([]);
});
