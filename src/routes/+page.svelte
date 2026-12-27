<script>
	import '@fontsource-variable/space-grotesk';
	import '@fontsource/space-mono';
	import '../app.css';
	import { onMount } from 'svelte';
	import Roll from '../lib/Roll.svelte';
	import Tool from '../lib/Tool.svelte';
	import { prefs } from '../lib/prefs.svelte.js';

	const views = ['convert', 'compress', 'settings', 'about'];
	let view = $state('convert'), ready = $state(false);
	const read = () => (view = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'convert');
	onMount(() => {
		try { Object.assign(prefs, JSON.parse(localStorage.dunk)); } catch {}
		read();
		if (import.meta.env.PROD) { navigator.serviceWorker?.register('/sw.js'); navigator.serviceWorker?.ready.then((r) => r.active.postMessage(['/', ...performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin))])); }
		ready = true;
	});
	$effect(() => {
		if (!ready) return;
		localStorage.dunk = JSON.stringify(prefs);
		document.documentElement.dataset.theme = prefs.theme;
	});
</script>

<svelte:head><title>dunk</title></svelte:head>
<svelte:window onhashchange={read} onkeydown={(e) => {
	if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return;
	const v = views[e.key - 1];
	if (v) location.hash = v;
}} />

<div class="app">
	<nav>
		<b><svg viewBox="0 0 24 24" aria-hidden="true"><g class="cookie"><circle cx="12" cy="9" r="6.5"/><path d="M10 7h.01M14 9h.01M11 11h.01"/></g><path d="M3 16q2.25-2 4.5 0t4.5 0t4.5 0t4.5 0"/></svg>dunk</b>
		{#each views as v}
			<a href="#{v}" aria-current={view === v ? 'page' : undefined}>
				<svg viewBox="0 0 24 24" aria-hidden="true">{#if v === 'settings'}
					<path d="M4 8h16M4 16h16" /><circle class="k1" cx="9" cy="8" r="2.2" /><circle class="k2" cx="15" cy="16" r="2.2" />
				{:else if v === 'about'}
					<circle cx="12" cy="12" r="8" /><path d="M12 11v5" /><path class="tittle" d="M12 8h.01" />
				{:else}
					<path class="shaft" d="M4 12h16" /><path class="head" pathLength="1" d="M14 6l6 6-6 6" />
				{/if}</svg>{v}
			</a>
		{/each}
	</nav>
	<main>
		{#each ['convert', 'compress'] as mode}
			<div class={['view', { on: view === mode }]}>
				<h1>{mode === 'convert' ? 'convert images' : 'compress images'}</h1>
				<Tool {mode} active={view === mode} />
			</div>
		{/each}
		<div class={['view page', { on: view === 'settings' }]}>
			<h1>settings</h1>
			<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4v16M12 8h6M12 12h8M12 16h6"/></svg>theme</span>
				<div class="seg" style="--n:{prefs.theme === 'oled' ? 1 : 0};--c:2">
					{#each ['warm', 'oled'] as t}<button aria-pressed={prefs.theme === t} onclick={() => (prefs.theme = t)}>{t}</button>{/each}
				</div>
			</div>
			<div class="row"><label for="sq"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h13l-4-4M19 15H6l4 4"/></svg>convert quality</label><input id="sq" type="range" min="10" max="100" bind:value={prefs.q} /><output><Roll value={prefs.q} /></output></div>
			<div class="row"><label for="sc"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l6 6M10 5v5H5M20 20l-6-6M14 19v-5h5"/></svg>compress quality</label><input id="sc" type="range" min="10" max="100" bind:value={prefs.cq} /><output><Roll value={prefs.cq} /></output></div>
			<div class="row"><label for="sb"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4s6 6.5 6 10.5a6 6 0 0 1-12 0C6 10.500 12 4 12 4z"/></svg>jpg background</label><input id="sb" type="color" bind:value={prefs.fill} /></div>
		</div>
		<div class={['view page', { on: view === 'about' }]}>
			<h1>about</h1>
			<p>dunk converts and compresses png, jpg and webp images. everything happens in your browser, so nothing gets uploaded.</p>
			<p>keys: 1 to 4 switch pages, o picks files, esc closes compare. click a thumbnail to compare.</p>
			<p>new files drop location and other photo metadata, unless compress keeps your original because it was already smaller.</p>
		</div>
	</main>
</div>
