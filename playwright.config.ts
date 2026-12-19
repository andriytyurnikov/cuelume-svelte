import { defineConfig, devices } from '@playwright/test';

// A port of its own, so a preview of another project is never tested by mistake.
// (Not 4190: browsers block it.)
const PORT = 4191;
const CONSUMER_PORT = 4192;

/** The app of e2e/consumer.ts, which has this package from its tarball. */
export const CONSUMER = `http://localhost:${CONSUMER_PORT}`;

export default defineConfig({
	testDir: './e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 1 : undefined,
	reporter: [['list'], ['html', { open: 'never' }]],
	use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry' },
	projects: [
		{ name: 'chromium', use: { ...devices['Desktop Chrome'] } },
		{ name: 'webkit', use: { ...devices['Desktop Safari'] } },
		{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }
	],
	// Started one after the other: both begin by building in this repo.
	webServer: [
		{
			command: `bun e2e/consumer.ts --port ${CONSUMER_PORT} --strictPort`,
			url: CONSUMER,
			timeout: 180_000,
			reuseExistingServer: false
		},
		{
			command: `bun run build && bun run preview --port ${PORT} --strictPort`,
			url: `http://localhost:${PORT}`,
			reuseExistingServer: false
		}
	]
});
