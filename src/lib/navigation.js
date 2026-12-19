/*
 * Which navigate cue a SvelteKit navigation earns, if any.
 *
 * A client-side move between pages plays `navigate`, falling when the browser goes back.
 * Nothing plays for a navigation that unloads the document (another site, a full reload),
 * for a form submission (its button carries its own cue), or for a move that stays on the
 * same page, such as a link to the page already open, or a shallow goto (a dialog with an
 * address of its own): the page itself does not change.
 */

/**
 * @typedef {{
 *   type: import('$app/navigation').NavigationType,
 *   shallow?: boolean,
 *   delta?: number,
 *   from: { url: URL } | null,
 *   to: { url: URL } | null,
 *   willUnload: boolean
 * }} Move what is read of a SvelteKit navigation
 */

/**
 * @param {Move} navigation
 * @returns {{ direction: 'forward' | 'back' } | null}
 */
export function navigationCue({ type, shallow, delta, from, to, willUnload }) {
	if (willUnload || !to || type === 'enter' || type === 'leave' || type === 'form') return null;
	// A popstate marked shallow arrives from another page, so it does change the page.
	if (shallow && type === 'goto') return null;
	if (from && from.url.pathname === to.url.pathname && from.url.search === to.url.search) {
		return null;
	}
	return { direction: type === 'popstate' && (delta ?? 0) < 0 ? 'back' : 'forward' };
}
