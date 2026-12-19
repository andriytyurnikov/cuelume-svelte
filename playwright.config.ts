import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// A port of its own, so a preview of another project is never tested by mistake.
// (Not 4190: browsers block it.)
const PORT = 4191;
const CONSUMER_PORT = 4192;
const CONSUMER_DEV_PORT = 4193;

/** The app of e2e/consumer.ts, which has this package from its tarball. */
export const CONSUMER = `http://localhost:${CONSUMER_PORT}`;
/** The same app, as its author runs it. */
export const CONSUMER_DEV = `http://localhost:${CONSUMER_DEV_PORT}`;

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
	// Started one after the other: the second needs the first's app, and the others build in this repo.
	webServer: [
		{
			command: `bun e2e/consumer.ts --port ${CONSUMER_PORT} --strictPort`,
			url: CONSUMER,
			timeout: 180_000,
			reuseExistingServer: false
		},
		{
			command: `npm run dev -- --port ${CONSUMER_DEV_PORT} --strictPort`,
			cwd: join(tmpdir(), 'cuelume-svelte-consumer/app'),
			url: CONSUMER_DEV,
			reuseExistingServer: false
		},
		{
			command: `bun run build && bun run preview --port ${PORT} --strictPort`,
			url: `http://localhost:${PORT}`,
			reuseExistingServer: false
		}
	]
});
