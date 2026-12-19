import type { Page } from '@playwright/test';
import { expect, heard, played, test } from './audio';

const cue = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const save = (page: Page) => cue(page, 'Save');
const sound = (page: Page) => cue(page, 'Sound');

/** Opens the demo, and gets its audio going as a visitor's first click does. */
async function open(page: Page) {
	await page.goto('/', { waitUntil: 'networkidle' });
	await heard(page, () => cue(page, 'error').click());
}

const set = (page: Page, label: string, value: number) =>
	page.getByLabel(label, { exact: true }).fill(String(value));

test('a layout’s volume, levels and theme shape its cues', async ({ page }) => {
	await open(page);
	// Outcome cues play the same every time, so their gains compare. The first one is the cue's own.
	const error = () => played(page, () => cue(page, 'error').click());
	const [half] = await error();

	await set(page, 'Volume', 0.25);
	expect((await error())[0] / half).toBeCloseTo(0.5);
	await set(page, 'Level of error', 2);
	expect((await error())[0] / half).toBeCloseTo(1);
	await set(page, 'Level of error', 0.5);
	expect((await error())[0] / half).toBeCloseTo(0.25);

	const glass = await error();
	await page.getByLabel('Theme').selectOption('mech');
	expect(await error()).not.toEqual(glass);
});

test('a navigation sounds, unless the layout says not to', async ({ page }) => {
	await open(page);
	const go = (name: string) => async () => {
		await page.getByRole('link', { name }).click();
		await expect(page.getByRole('heading', { name })).toBeVisible();
	};
	expect(await played(page, go('Second page'))).not.toEqual([]);
	expect(await played(page, go('Cues'))).not.toEqual([]);
	expect(await played(page, go('Cues'))).toEqual([]); // the page already open

	await page.getByLabel('Navigations sound').uncheck();
	expect(await played(page, go('Second page'))).toEqual([]);
});

test('controls are bound only while the layout is up', async ({ page }) => {
	await open(page);
	expect(await played(page, () => save(page).click())).not.toEqual([]);

	await page.getByRole('link', { name: 'Outside the layout' }).click();
	await expect(page.getByRole('heading', { name: 'Outside the layout' })).toBeVisible();
	expect(await played(page, () => save(page).click())).toEqual([]);

	await page.goBack();
	await expect(page.getByRole('heading', { name: 'Cues' })).toBeVisible();
	expect(await played(page, () => save(page).click())).not.toEqual([]);
});

test('a mute silences every cue and is remembered', async ({ page }) => {
	await open(page);
	await sound(page).click();
	await expect(sound(page)).toHaveAttribute('aria-pressed', 'false');
	expect(await played(page, () => save(page).click())).toEqual([]);
	expect(await played(page, () => cue(page, 'error').click())).toEqual([]);

	// Turned on again, it answers in the same click.
	expect(await played(page, () => sound(page).click())).not.toEqual([]);
	await expect(page.locator('html')).not.toHaveAttribute('data-sound');

	await sound(page).click();
	await page.reload({ waitUntil: 'networkidle' });
	await expect(page.locator('html')).toHaveAttribute('data-sound', 'off');
	await expect(sound(page)).toHaveAttribute('aria-pressed', 'false');

	await sound(page).click();
	await page.reload({ waitUntil: 'networkidle' });
	await expect(sound(page)).toHaveAttribute('aria-pressed', 'true');
});

test('a mute reaches the other open tabs, except one that opted out', async ({ context }) => {
	const [here, there, apart] = await Promise.all([1, 2, 3].map(() => context.newPage()));
	// One after another: a tab in the background may hold its first click back.
	for (const page of [apart, there, here]) await open(page);
	await apart.getByLabel('Follow other tabs').uncheck();

	await sound(here).click();
	await expect(sound(there)).toHaveAttribute('aria-pressed', 'false');
	await expect(there.locator('html')).toHaveAttribute('data-sound', 'off');
	await expect(sound(apart)).toHaveAttribute('aria-pressed', 'true');

	await sound(there).click();
	await expect(sound(here)).toHaveAttribute('aria-pressed', 'true');
});
