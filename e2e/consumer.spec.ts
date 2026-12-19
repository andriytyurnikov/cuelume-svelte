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

/** What the console tells of cuelume's attributes: where and which, but not what is wrong. */
function warnings(page: Page) {
	const told: string[] = [];
	page.on('console', (message) => {
		const [, what] = message.text().match(/^\[cuelume-svelte\] (.+?): /) ?? [];
		if (what) told.push(what);
	});
	return told;
}

/** Written by consumer.ts. The positions are from a field internal to Svelte. */
const PAGE = 'src/routes/misspelt/+page.svelte';

test('in development, the console tells of misspelt attributes', async ({ page }) => {
	const told = warnings(page);
	await page.goto(`${CONSUMER_DEV}/misspelt`, { waitUntil: 'networkidle' });
	// The dev server may load the page twice, the first time it is asked for.
	await expect
		.poll(() => [...new Set(told)].sort())
		.toEqual([
			`${PAGE}:5 data-cuelume-tap="sucess"`,
			`${PAGE}:6 data-cuelume-tap="false"`,
			`${PAGE}:7 data-cuelume-tpa`,
			`${PAGE}:8 data-cuelume-emphasis="loud"`
		]);

	// What comes later is checked too, and each line told of once.
	told.length = 0;
	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByText('Four')).toBeVisible();
	await expect
		.poll(() => [...told].sort())
		.toEqual([
			`${PAGE}:11 data-cuelume-theme="glass"`,
			`${PAGE}:13 data-cuelume-theme="glass"`,
			`${PAGE}:14 data-cuelume-theme="steel"`
		]);

	// Svelte knows no line for what it didn't make.
	told.length = 0;
	await page.evaluate(() => {
		const element = document.createElement('p');
		element.setAttribute('data-cuelume-theme', 'wood');
		document.body.append(element);
	});
	await expect.poll(() => told).toEqual(['data-cuelume-theme="wood"']);
});

test('in production, the console says nothing of them', async ({ page }) => {
	const told = warnings(page);
	await page.goto('/misspelt', { waitUntil: 'networkidle' });
	await heard(page, () => page.getByRole('button', { name: 'Save' }).click());
	await expect(page.getByText('Four')).toBeVisible();
	expect(told).toEqual([]);
});
