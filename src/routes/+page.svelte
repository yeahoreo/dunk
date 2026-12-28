<script>
	import '@fontsource-variable/space-grotesk';
	import '@fontsource/space-mono';
	import '../app.css';
	import { onMount } from 'svelte';
	import Roll from '../lib/Roll.svelte';
	import SubNav from '../lib/SubNav.svelte';
	import Updates from '../lib/Updates.svelte';
	import Queue from '../lib/Queue.svelte';
	import { kindOf } from '../lib/route.js';
	import { dropped } from '../lib/files.js';
	import Select from '../lib/Select.svelte';
	import PdfTool from '../lib/PdfTool.svelte';
	import AudioTool from '../lib/AudioTool.svelte';
	import Tool from '../lib/Tool.svelte';
	import { prefs, defaults } from '../lib/prefs.svelte.js';

	const views = ['convert', 'compress', 'updates', 'settings', 'about'];
	const tabs = views.filter((v) => v !== 'updates');
	const faq = [
		['are my files uploaded?', 'no. everything is converted in your browser.'],
		['why did my file get bigger?', 'some formats hold more data. a jpg saved as png usually grows, and so does audio saved as wav.'],
		['what happens to photo metadata?', 'newly made images drop it, including location.'],
		['does it work offline?', 'yes, after one visit. some converters need to be used once while online.'],
		['is there a size limit?', 'no fixed one, but phones can run out of memory and very large images are scaled down.']
	];
	let ckind = $state('images'), tab = $state('images'), part = $state('overview'), asked = $state(-1), over = $state(false);
	const tools = {};
	let queueBox;
	function drop(e) {
		if (!e.dataTransfer.types.includes('Files')) return;
		e.preventDefault();
		over = false;
		dropped(e.dataTransfer).then(route);
	}
	// send each file to its tool, then show the first one's tab
	function route(files) {
		if (!files.length) return;
		const squeeze = view === 'compress';
		const where = (f) => {
			const k = kindOf(f);
			if (k === 'pdf') return ['convert', k];
			// heic and svg can only be converted
			if (k === 'images' && !/^image\/(png|jpeg|webp|avif)$/.test(f.type)) return ['convert', k];
			return [squeeze ? 'compress' : 'convert', k];
		};
		const groups = Object.groupBy(files, (f) => where(f).join('-'));
		for (const [key, list] of Object.entries(groups)) tools[key]?.add(list);
		const [v, k] = where(files[0]);
		if (v === 'convert') kind = k;
		else ckind = k;
		location.hash = v;
	}
	let kind = $state('images'), sure = $state(false), view = $state('convert'), ready = $state(false);
	const read = () => (view = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'convert');
	let file;
	function exportPrefs() {
		const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(prefs)])), download: 'dunk-settings.json' });
		a.click();
	}
	async function importPrefs() {
		try {
			const data = JSON.parse(await file.files[0].text());
			for (const k in defaults) if (typeof data[k] === typeof defaults[k]) prefs[k] = data[k];
		} catch {}
		file.value = '';
	}
	let cleared = $state(false);
	onMount(() => {
		try {
			const { suffix, ...old } = JSON.parse(localStorage.dunk);
			Object.assign(prefs, old);
			// the old "-dunk" switch is now a pattern
			if (suffix && !old.pattern) prefs.pattern = '{name}-dunk';
		} catch {}
		if (!location.hash && views.includes(prefs.start)) history.replaceState(null, '', '#' + prefs.start);
		read();
		if (import.meta.env.PROD) { navigator.serviceWorker?.register('/sw.js'); navigator.serviceWorker?.ready.then((r) => r.active.postMessage(['/', ...performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin))])); }
		ready = true;
	});
	$effect(() => {
		if (!ready) return;
		localStorage.dunk = JSON.stringify(prefs);
		document.documentElement.dataset.theme = prefs.theme;
		document.querySelector('meta[name=theme-color]').content = prefs.theme === 'oled' ? '#000000' : '#131210';
		Object.assign(document.documentElement.dataset, { calm: prefs.calm, accent: prefs.accent, texture: prefs.texture, sharp: prefs.sharp });
	});
</script>

<svelte:head><title>dunk</title></svelte:head>
<svelte:window ondragover={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); over = true; } }} ondragleave={(e) => { if (!e.relatedTarget) over = false; }} ondrop={drop} onhashchange={() => { queueBox?.close(); read(); }} onkeydown={(e) => {
	if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return;
	const v = views[e.key - 1];
	if (v) location.hash = v;
}} />

<div class="app">
	<nav style="--i:{tabs.indexOf(view === 'updates' ? 'about' : view)}">
		<b><a class="brand" href="#convert"><svg viewBox="0 0 24 24" aria-hidden="true"><g class="cookie"><circle cx="12" cy="9" r="6.5"/><path d="M10 7h.01M14 9h.01M11 11h.01"/></g><path d="M3 16q2.25-2 4.5 0t4.5 0t4.5 0t4.5 0"/></svg>dunk</a></b>
		{#each views as v}
			<a href="#{v}" class={v} aria-current={view === v ? 'page' : undefined}>
				{#if v === 'convert'}<svg class="tab" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h13l-4-4M19 16H6l4 4" /></svg>{/if}
				{#if v === 'compress'}<svg class="tab" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l6 6M10 5v5H5M20 20l-6-6M14 19v-5h5" /></svg>{/if}
				<svg class={{ rail: v === 'convert' || v === 'compress' }} viewBox="0 0 24 24" aria-hidden="true">{#if v === 'updates'}<path d="M12 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />{:else if v === 'settings'}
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
				<h1>convert<span class="wide">&nbsp;{kind}</span></h1>
				<div class="seg two" style="--n:{['images', 'audio', 'pdf'].indexOf(kind)};--c:3">
					{#each ['images', 'audio', 'pdf'] as k}<button aria-pressed={kind === k} onclick={() => (kind = k)}>{k}</button>{/each}
				</div>
			</header>
			<div class={['sub', { on: kind === 'images' }]}><Tool bind:this={tools['convert-images']} mode="convert" active={view === 'convert' && kind === 'images'} /></div>
			<div class={['sub', { on: kind === 'audio' }]}><AudioTool bind:this={tools['convert-audio']} active={view === 'convert' && kind === 'audio'} /></div>
			<div class={['sub', { on: kind === 'pdf' }]}><PdfTool bind:this={tools['convert-pdf']}  active={view === 'convert' && kind === 'pdf'} /></div>
		</div>
		<div class={['view', { on: view === 'compress' }]}>
			<header class="top">
				<h1>compress<span class="wide">&nbsp;{ckind}</span></h1>
				<div class="seg duo" style="--n:{ckind === 'audio' ? 1 : 0};--c:2">
					{#each ['images', 'audio'] as k}<button aria-pressed={ckind === k} onclick={() => (ckind = k)}>{k}</button>{/each}
				</div>
			</header>
			<div class={['sub', { on: ckind === 'images' }]}><Tool bind:this={tools['compress-images']} mode="compress" active={view === 'compress' && ckind === 'images'} /></div>
			<div class={['sub', { on: ckind === 'audio' }]}><AudioTool bind:this={tools['compress-audio']} mode="compress" active={view === 'compress' && ckind === 'audio'} /></div>
		</div>
		<div class={['view page', { on: view === 'settings' }]}>
			<h1>settings</h1>
			<div class="split">
<SubNav items={['images', 'look', 'audio', 'files']} bind:value={tab} />
<div class="cols one">
<section class={{ on: tab === 'images' }}>
<h2>images</h2>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7zM14 3v4h4"/></svg>default format<small>for new images</small></span><Select label="default format" bind:value={prefs.format} options={['jpg', 'png', 'webp', 'avif']} /></div>
<div class="row"><label for="sq"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h13l-4-4M19 15H6l4 4"/></svg>convert quality<small>higher keeps more detail</small></label><input id="sq" type="range" min="10" max="100" bind:value={prefs.q} /><output><Roll value={prefs.q} /></output></div>
<div class="row"><label for="sc"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l6 6M10 5v5H5M20 20l-6-6M14 19v-5h5"/></svg>compress quality<small>lower makes smaller files</small></label><input id="sc" type="range" min="10" max="100" bind:value={prefs.cq} /><output><Roll value={prefs.cq} /></output></div>
<div class="row"><label for="sb"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4s6 6.5 6 10.5a6 6 0 0 1-12 0C6 10.500 12 4 12 4z"/></svg>jpg background<small>fills see-through areas</small></label><input id="sb" type="color" bind:value={prefs.fill} /></div>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6"/></svg>resize by default<small>longest side, set on the tool page</small></span><button class="switch" role="switch" aria-label="resize by default" aria-checked={prefs.resize} onclick={() => (prefs.resize = !prefs.resize)}></button></div>
</section>
<section class={{ on: tab === 'look' }}>
<h2>look</h2>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4v16M12 8h6M12 12h8M12 16h6"/></svg>theme<small>oled is pure black</small></span>
				<div class="seg two" style="--n:{prefs.theme === 'oled' ? 1 : 0};--c:2">
					{#each ['warm', 'oled'] as t}<button aria-pressed={prefs.theme === t} onclick={() => (prefs.theme = t)}>{t}</button>{/each}
				</div>
			</div>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 0 0 16c3 0 0-4 3-5s5 0 5-3c0-5-4-8-8-8"/></svg>accent<small>buttons and highlights</small></span><div class="swatches">{#each ['cream', 'mint', 'sky', 'clay', 'rose'] as c}<button class="sw {c}" aria-label={c} aria-pressed={prefs.accent === c} onclick={() => (prefs.accent = c)}></button>{/each}</div></div>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h1M12 6h1M18 6h1M6 12h1M12 12h1M18 12h1M6 18h1M12 18h1M18 18h1"/></svg>halftone dots<small>on the drop zone</small></span><button class="switch" role="switch" aria-label="halftone dots" aria-checked={prefs.texture} onclick={() => (prefs.texture = !prefs.texture)}></button></div>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V5h14"/></svg>sharp corners<small>square everything off</small></span><button class="switch" role="switch" aria-label="sharp corners" aria-checked={prefs.sharp} onclick={() => (prefs.sharp = !prefs.sharp)}></button></div>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>reduce motion<small>turns animations off</small></span><button class="switch" role="switch" aria-label="reduce motion" aria-checked={prefs.calm} onclick={() => (prefs.calm = !prefs.calm)}></button></div>
</section>
<section class={{ on: tab === 'audio' }}>
<h2>audio</h2>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17V5l9-2v12M10 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0"/></svg>default format<small>for new audio</small></span><div class="seg" style="--n:{['mp3', 'wav', 'ogg'].indexOf(prefs.aformat)};--c:3">{#each ['mp3', 'wav', 'ogg'] as o, n}<button aria-pressed={prefs.aformat === o} onclick={() => (prefs.aformat = o)}>{o}</button>{/each}</div></div>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20v-6M12 20V4M19 20v-10"/></svg>quality<small>higher means bigger files</small></span><div class="seg" style="--n:{[0, 1, 2].indexOf(prefs.alevel)};--c:3">{#each [0, 1, 2] as o, n}<button aria-pressed={prefs.alevel === o} onclick={() => (prefs.alevel = o)}>{['low', 'mid', 'high'][n]}</button>{/each}</div></div>
</section>
<section class={{ on: tab === 'files' }}>
<h2>files</h2>
<div class="row"><label for="pat"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h8l8 7-8 7H4z"/></svg>file names<small>use {'{name}'}, {'{n}'} or {'{date}'}</small></label><input id="pat" class="text" maxlength="60" placeholder={'{name}'} bind:value={prefs.pattern} /></div>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>auto download<small>save each file when ready</small></span><button class="switch" role="switch" aria-label="auto download" aria-checked={prefs.autosave} onclick={() => (prefs.autosave = !prefs.autosave)}></button></div>
<div class="row"><span class="label"><svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9H4z"/></svg>open on<small>the first page you see</small></span><div class="seg two" style="--n:{['convert', 'compress'].indexOf(prefs.start)};--c:2">{#each ['convert', 'compress'] as o, n}<button aria-pressed={prefs.start === o} onclick={() => (prefs.start = o)}>{o}</button>{/each}</div></div>
<div class="btns"><button onclick={exportPrefs}>export</button><button onclick={() => file.click()}>import</button><button onclick={async () => { await caches?.delete('dunk'); cleared = true; }}>{cleared ? 'cache cleared' : 'clear offline cache'}</button><button onclick={() => { if (sure) Object.assign(prefs, defaults); sure = !sure; }} onblur={() => (sure = false)}>{sure ? 'click again to reset' : 'reset'}</button></div>
<input bind:this={file} type="file" accept=".json" hidden onchange={importPrefs} />
</section>
</div>
</div>
</div>
		<div class={['view', { on: view === 'updates' }]}>
			<Updates />
		</div>
		<div class={['view page', { on: view === 'about' }]}>
			<h1>about</h1>
			<div class="split">
			<SubNav items={['overview', 'formats', 'tips', 'questions', 'shortcuts']} bind:value={part} />
			<div class="cols one">
<section class={{ on: part === 'overview' }}>
<h2>how it works</h2>
			<p>your browser reads each image, redraws it and saves it in the format you pick, one file at a time.</p>
			<h2>privacy</h2>
			<p>nothing gets uploaded. new files drop location and other photo metadata, unless compress keeps your original because it was already smaller.</p>
			<p><a href="https://github.com/yeahoreo/dunk" target="_blank" rel="noreferrer">source on github</a> · <a href="#updates">what’s new</a></p>
</section>
<section class={{ on: part === 'formats' }}>
<h2>formats</h2>
			<dl><dt>jpg</dt><dd>photos, no transparency</dd><dt>png</dt><dd>sharp graphics, keeps transparency</dd><dt>webp</dt><dd>small files, keeps transparency</dd><dt>avif</dt><dd>smaller still, slower to make</dd><dt>heic, svg</dt><dd>can be converted from</dd><dt>audio</dt><dd>mp3, wav and ogg out, plus m4a and flac in</dd><dt>pdf</dt><dd>merge, split, turn into jpg or shrink</dd></dl>
</section>
<section class={{ on: part === 'tips' }}>
<h2>converting</h2>
<ul class="list"><li>drop or pick files, choose a format, download one, a zip or a pdf</li><li>each file can have its own format</li><li>click a finished thumbnail to compare</li><li>paste a screenshot with ctrl v</li></ul>
<h2>compressing</h2>
<ul class="list"><li>resize for the biggest savings</li><li>png shrinks by using fewer colours</li><li>files that would grow are left alone</li></ul>
<h2>audio</h2>
<ul class="list"><li>wav cannot restore lost quality</li><li>high mp3 is 320 kbps</li><li>long files need a lot of memory</li></ul>
</section>
<section class={{ on: part === 'questions' }}>
<h2>questions</h2>
{#each faq as [q, a], n}
				<div class={['faq', { open: asked === n }]}>
					<button aria-expanded={asked === n} onclick={() => (asked = asked === n ? -1 : n)}>{q}<i></i></button>
					<div><p>{a}</p></div>
				</div>
			{/each}
</section>
<section class={{ on: part === 'shortcuts' }}>
<h2>shortcuts</h2>
			<dl><dt>1 to 5</dt><dd>switch pages</dd><dt>o</dt><dd>pick files</dd><dt>ctrl v</dt><dd>paste an image</dd><dt>esc</dt><dd>close compare or editor</dd></dl>
</section>
</div>
			</div>
		</div>
	</main>
	<Queue bind:this={queueBox} />
	<div class={['dropall', { over }]} aria-hidden="true"><p>drop it anywhere<small>images, audio, video or pdf</small></p></div>
</div>
