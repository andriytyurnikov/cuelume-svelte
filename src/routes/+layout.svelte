<script>
	import { resolve } from '$app/paths';

	let { children } = $props();
</script>

<svelte:head><title>cuelume-svelte</title></svelte:head>

<nav>
	<a href={resolve('/(sounding)')}>Cues</a>
	<a href={resolve('/(sounding)/second')}>Second page</a>
	<a href={resolve('/muted')}>Starts muted</a>
	<a href={resolve('/silent')}>Outside the layout</a>
</nav>

{@render children()}

<style>
	:global(body) {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 1rem;
		font-family: system-ui, sans-serif;
		line-height: 1.5;
	}

	nav {
		display: flex;
		gap: 1rem;
	}
</style>
