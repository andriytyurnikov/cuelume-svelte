import { CONSUMER } from '../playwright.config';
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
