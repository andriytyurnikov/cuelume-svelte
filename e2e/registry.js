/*
 * Loaded into Svelte's CLI by consumer.ts: npm's registry, as it will be once this package is
 * published. The CLI then downloads, unpacks and runs the add-on by its own code.
 */
import { readFileSync } from 'node:fs';

const { PACKAGE, TARBALL } = /** @type {Record<string, string>} */ (process.env);
const manifest = JSON.parse(readFileSync(PACKAGE, 'utf8'));
const url = `https://registry.npmjs.org/${manifest.name}`;
const { fetch } = globalThis;

globalThis.fetch = /** @type {typeof fetch} */ (
	async (input, init) => {
		if (String(input) === `${url}/latest`) {
			return Response.json({ ...manifest, dist: { tarball: `${url}/-/package.tgz` } });
		}
		if (String(input) === `${url}/-/package.tgz`) return new Response(readFileSync(TARBALL));
		return fetch(input, init);
	}
);
