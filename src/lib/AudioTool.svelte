<script>
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import { zipSync } from 'fflate';
	import { queue } from './queue.svelte.js';
	import { rename, dropped } from './files.js';
	import Trimmer from './Trimmer.svelte';
	import { prefs } from './prefs.svelte.js';

	let { active, mode = 'convert' } = $props();
	const small = $derived(mode === 'compress');
	const key = $derived(small ? 'acompress' : 'audio');
	let trimmer;
	let items = $state([]), over = $state(false), input, worker, run = 0, seq = 0, busy = false;
	const format = $derived(small ? 'mp3' : prefs.aformat), level = $derived(small ? prefs.clevel : prefs.alevel);
	$effect(() => { format; level; const t = setTimeout(() => worker && redo(), 50); return () => clearTimeout(t); });
	$effect(() => {
		queue[key] = items.map((i) => ({ name: i.file.name, id: i.id, ready: !!i.blob, error: i.error, progress: i.progress, save: () => save(i.blob, name(i)), get: () => ({ name: name(i), blob: i.blob }), remove: () => (items = items.filter((x) => x !== i)) }));
	});
	const done = $derived(items.filter((i) => i.blob));
	const anim = $derived({ duration: prefs.calm ? 0 : 400 });
	const size = (b) => (b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' kb' : (b / 1e6).toFixed(1) + ' mb');
	const name = (i) => rename(prefs.pattern, i.file, items.indexOf(i) + 1, i.ext);

	async function next() {
		const i = !busy && items.find((i) => !i.blob && !i.error);
		if (!i) return;
		busy = true;
		const job = run;
		try {
			// decoding here resamples everything to 44.1 khz
			const a = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await i.file.arrayBuffer());
			const cut = i.trim ?? { from: 0, to: 1 };
			const ch = Array.from({ length: Math.min(2, a.numberOfChannels) }, (_, n) => a.getChannelData(n).slice(Math.floor(cut.from * a.length), Math.ceil(cut.to * a.length)));
			if (job !== run) { busy = false; return next(); }
			i.ext = format;
			worker.postMessage({ id: [i.id, job, i.v], kbps: small ? [64, 96, 128][level] : undefined, ch, rate: a.sampleRate, format, level }, ch.map((c) => c.buffer));
		} catch {
			i.error = true;
			busy = false;
			next();
		}
	}
	function redo() { run++; for (const i of items) { i.blob = null; i.error = false; } next(); }
	export function add(list) {
		for (const file of list)
			if (/^(audio|video)\//.test(file.type) || /\.(mp3|wav|ogg|m4a|flac|mp4|mov|webm)$/i.test(file.name))
				items.push({ id: ++seq, file, blob: null, error: false, ext: format, v: 0, trim: null });
		next();
	}
	function trim(i, t) { i.trim = t; i.v++; i.blob = null; i.error = false; next(); }
	function save(blob, filename) {
		const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 30000);
	}
	async function zip() {
		const files = {};
		for (const i of done) files[files[name(i)] ? i.id + '-' + name(i) : name(i)] = [new Uint8Array(await i.blob.arrayBuffer()), { level: 0 }];
		save(new Blob([zipSync(files)], { type: 'application/zip' }), 'dunk.zip');
	}
	onMount(() => {
		worker = new Worker(new URL('./audioWorker.js', import.meta.url), { type: 'module' });
		worker.onmessage = ({ data }) => {
			const [id, job, v] = data.id;
			if (data.progress) { const i = items.find((i) => i.id === id); if (i && job === run) i.progress = data.progress; return; }
			const i = items.find((i) => i.id === id);
			if (i && job === run && v === i.v) {
				i.same = small && !i.trim && data.blob?.size >= i.file.size;
				if (i.same) i.ext = i.file.name.split('.').pop();
				i.blob = i.same ? i.file : (data.blob ?? null); i.error = !!data.error; if (prefs.autosave && i.blob && !i.auto) { i.auto = true; save(i.blob, name(i)); } }
			busy = false;
			next();
		};
		return () => worker.terminate();
	});
</script>


<Trimmer bind:this={trimmer} onapply={trim} />

<div class="tool">
	<section>
		<button class={['drop', { over }]} onclick={() => input.click()}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path class="arrow" d="M12 15V4M7 9l5-5 5 5" /><path d="M4 15v5h16v-5" /></svg>
			<span class="wide">drop audio or click to pick</span><span class="narrow">tap to pick audio</span>
			<small>audio, or a video to pull the sound from</small>
		</button>
		<input bind:this={input} type="file" multiple accept="audio/*,video/*,.flac" hidden onchange={() => { add(input.files); input.value = ''; }} />
		<ul>
			{#each items as i (i.id)}
				<li class={{ busy: !i.blob && !i.error }} transition:slide={anim}>
					<div class="info">
						<span>{i.file.name}</span>
						<small>{size(i.file.size)} {i.same ? 'already small' : i.blob ? `to ${size(i.blob.size)} ${i.ext}` : i.error ? "couldn't read this file" : 'converting'}</small>
					</div>
					<button class={['icon', { on: i.trim }]} disabled={!i.blob && !i.error} aria-label="trim" onclick={() => trimmer.show(i).catch(() => (i.error = true))}><svg viewBox="0 0 24 24"><path d="M7 5v14M17 5v14M3 9v6M21 9v6M11 10v4M14 8v8" /></svg></button>
					<button class="icon" disabled={!i.blob} aria-label="download" onclick={() => save(i.blob, name(i))}><svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg></button>
					<button class="icon x" aria-label="remove" onclick={() => (items = items.filter((x) => x !== i))}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
				</li>
			{/each}
		</ul>
		{#if items.length}<button class="clear" transition:slide={anim} onclick={() => (items = [])}>clear all</button>{/if}
	</section>
	<aside>
		{#if !small}
		<div class="row"><span class="label">convert to</span>
			<div class="seg" style="--n:{['mp3', 'wav', 'ogg'].indexOf(format)};--c:3">
				{#each ['mp3', 'wav', 'ogg'] as f}<button aria-pressed={format === f} onclick={() => (prefs.aformat = f)}>{f}</button>{/each}
			</div>
		</div>
		{/if}
		<div class="row"><span class="label">quality<small>{small ? 'saved as mp3, low is smallest' : format === 'wav' ? 'wav is lossless' : 'higher is bigger'}</small></span>
			<div class="seg" style="--n:{level};--c:3">
				{#each ['low', 'mid', 'high'] as l, n}<button disabled={format === 'wav'} aria-pressed={level === n} onclick={() => (prefs[small ? 'clevel' : 'alevel'] = n)}>{l}</button>{/each}
			</div>
		</div>
		{#if items.length > 1}<button class="all" transition:slide={anim} disabled={!done.length} onclick={zip}>download {done.length} as zip</button>{/if}
	</aside>
</div>
