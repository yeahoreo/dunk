<script>
	import '@fontsource-variable/space-grotesk';
	import '@fontsource/space-mono';
	import '../app.css';
	import { onMount } from 'svelte';
	import Roll from '../lib/Roll.svelte';
	import Select from '../lib/Select.svelte';
	import AudioTool from '../lib/AudioTool.svelte';
	import Tool from '../lib/Tool.svelte';
	import { prefs, defaults } from '../lib/prefs.svelte.js';

	const views = ['convert', 'compress', 'settings', 'about'];
	let kind = $state('images'), sure = $state(false), view = $state('convert'), ready = $state(false);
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
		document.documentElement.dataset.calm = prefs.calm;
	});
</script>

<svelte:head><title>dunk</title></svelte:head>
<svelte:window onhashchange={read} onkeydown={(e) => {
	if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return;
	const v = views[e.key - 1];
	if (v) location.hash = v;
}} />

<div class="app">
	<nav style="--i:{views.indexOf(view)}">
		<b><svg viewBox="0 0 24 24" aria-hidden="true"><g class="cookie"><circle cx="12" cy="9" r="6.5"/><path d="M10 7h.01M14 9h.01M11 11h.01"/></g><path d="M3 16q2.25-2 4.5 0t4.5 0t4.5 0t4.5 0"/></svg>dunk</b>
		{#each views as v}
			<a href="#{v}" aria-current={view === v ? 'page' : undefined}>
				{#if v === 'convert'}<svg class="tab" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h13l-4-4M19 16H6l4 4" /></svg>{/if}
				{#if v === 'compress'}<svg class="tab" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l6 6M10 5v5H5M20 20l-6-6M14 19v-5h5" /></svg>{/if}
				<svg class={{ rail: v === 'convert' || v === 'compress' }} viewBox="0 0 24 24" aria-hidden="true">{#if v === 'settings'}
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
		<div class={['view', { on: view === 'convert' }]}>
			<header class="top">
				<h1>convert {kind}</h1>
				<div class="seg" style="--n:{kind === 'audio' ? 1 : 0};--c:2">
					{#each ['images', 'audio'] as k}<button aria-pressed={kind === k} onclick={() => (kind = k)}>{k}</button>{/each}
				</div>
			</header>
			<div class={['sub', { on: kind === 'images' }]}><Tool mode="convert" active={view === 'convert' && kind === 'images'} /></div>
			<div class={['sub', { on: kind === 'audio' }]}><AudioTool active={view === 'convert' && kind === 'audio'} /></div>
		</div>
		<div class={['view', { on: view === 'compress' }]}>
			<h1>compress images</h1>
			<Tool mode="compress" active={view === 'compress'} />
		</div>
		<div class={['view page', { on: view === 'settings' }]}>
			<h1>settings</h1>
			<div class="cols">
			<section>
			<h2>output</h2>
			<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7zM14 3v4h4"/></svg>default format</span><Select label="default format" bind:value={prefs.format} options={['jpg', 'png', 'webp', 'avif']} /></div>
			<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6"/></svg>resize by default<small>longest side, set on the tool page</small></span><button class="switch" role="switch" aria-label="resize by default" aria-checked={prefs.resize} onclick={() => (prefs.resize = !prefs.resize)}></button></div>
			<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h8l8 7-8 7H4z"/></svg>add -dunk to names<small>keeps originals apart</small></span><button class="switch" role="switch" aria-label="add -dunk to names" aria-checked={prefs.suffix} onclick={() => (prefs.suffix = !prefs.suffix)}></button></div>
			</section>
			<section>
			<h2>look and quality</h2>
			<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4v16M12 8h6M12 12h8M12 16h6"/></svg>theme</span>
				<div class="seg" style="--n:{prefs.theme === 'oled' ? 1 : 0};--c:2">
					{#each ['warm', 'oled'] as t}<button aria-pressed={prefs.theme === t} onclick={() => (prefs.theme = t)}>{t}</button>{/each}
				</div>
			</div>
			<div class="row"><label for="sq"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h13l-4-4M19 15H6l4 4"/></svg>convert quality</label><input id="sq" type="range" min="10" max="100" bind:value={prefs.q} /><output><Roll value={prefs.q} /></output></div>
			<div class="row"><label for="sc"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l6 6M10 5v5H5M20 20l-6-6M14 19v-5h5"/></svg>compress quality</label><input id="sc" type="range" min="10" max="100" bind:value={prefs.cq} /><output><Roll value={prefs.cq} /></output></div>
			<div class="row"><label for="sb"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4s6 6.5 6 10.5a6 6 0 0 1-12 0C6 10.500 12 4 12 4z"/></svg>jpg background</label><input id="sb" type="color" bind:value={prefs.fill} /></div>
		
			<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>reduce motion<small>turns animations off</small></span><button class="switch" role="switch" aria-label="reduce motion" aria-checked={prefs.calm} onclick={() => (prefs.calm = !prefs.calm)}></button></div>
			<button class="clear" onclick={() => { if (sure) Object.assign(prefs, defaults); sure = !sure; }} onblur={() => (sure = false)}>{sure ? 'click again to reset' : 'reset settings'}</button>
			</section>
			</div>
		</div>
		<div class={['view page', { on: view === 'about' }]}>
			<h1>about</h1>
			<div class="cols">
			<section>
			<h2>how it works</h2>
			<p>your browser reads each image, redraws it and saves it in the format you pick, one file at a time.</p>
			<h2>privacy</h2>
			<p>nothing gets uploaded. new files drop location and other photo metadata, unless compress keeps your original because it was already smaller.</p>
			<p><a href="https://github.com/yeahoreo/dunk" target="_blank" rel="noreferrer">source on github</a></p>
			</section>
			<section>
			<h2>formats</h2>
			<dl><dt>jpg</dt><dd>photos, no transparency</dd><dt>png</dt><dd>sharp graphics, keeps transparency</dd><dt>webp</dt><dd>small files, keeps transparency</dd><dt>avif</dt><dd>smaller still, slower to make</dd><dt>heic, svg</dt><dd>can be converted from</dd><dt>audio</dt><dd>mp3, wav and ogg out, plus m4a and flac in</dd></dl>
			<h2>shortcuts</h2>
			<dl><dt>1 to 4</dt><dd>switch pages</dd><dt>o</dt><dd>pick files</dd><dt>ctrl v</dt><dd>paste an image</dd><dt>esc</dt><dd>close compare</dd></dl>
			</section>
			</div>
		</div>
	</main>
</div>
