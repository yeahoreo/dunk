<script>
	import '@fontsource-variable/space-grotesk';
	import '@fontsource/space-mono';
	import '../app.css';
	import { onMount } from 'svelte';
	import Tool from '../lib/Tool.svelte';
	import { prefs } from '../lib/prefs.svelte.js';

	const views = ['convert', 'compress', 'settings', 'about'];
	let view = $state('convert'), ready = $state(false);
	const read = () => (view = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'convert');
	onMount(() => {
		try { Object.assign(prefs, JSON.parse(localStorage.dunk)); } catch {}
		read();
		ready = true;
	});
	$effect(() => {
		if (!ready) return;
		localStorage.dunk = JSON.stringify(prefs);
		document.documentElement.dataset.theme = prefs.theme;
	});
</script>

<svelte:head><title>dunk</title></svelte:head>
<svelte:window onhashchange={read} />

<div class="app">
	<nav>
		<b>dunk</b>
		{#each views as v}
			<a href="#{v}" aria-current={view === v ? 'page' : undefined}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path class="shaft" d="M4 12h16" /><path class="head" pathLength="1" d="M14 6l6 6-6 6" /></svg>{v}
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
			<div class="row"><span class="label">theme</span>
				<div class="seg" style="--n:{prefs.theme === 'oled' ? 1 : 0};--c:2">
					{#each ['warm', 'oled'] as t}<button aria-pressed={prefs.theme === t} onclick={() => (prefs.theme = t)}>{t}</button>{/each}
				</div>
			</div>
			<div class="row"><label for="sq">convert quality</label><input id="sq" type="range" min="10" max="100" bind:value={prefs.q} /><output>{prefs.q}</output></div>
			<div class="row"><label for="sc">compress quality</label><input id="sc" type="range" min="10" max="100" bind:value={prefs.cq} /><output>{prefs.cq}</output></div>
			<div class="row"><label for="sb">jpg background</label><input id="sb" type="color" bind:value={prefs.fill} /></div>
		</div>
		<div class={['view page', { on: view === 'about' }]}>
			<h1>about</h1>
			<p>dunk converts and compresses png, jpg and webp images. everything happens in your browser, so nothing gets uploaded.</p>
			<p>new files drop location and other photo metadata, unless compress keeps your original because it was already smaller.</p>
		</div>
	</main>
</div>
