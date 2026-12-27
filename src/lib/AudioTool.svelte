<script>
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import { zipSync } from 'fflate';
	import { queue } from './queue.svelte.js';
	import Info from './Info.svelte';
	import Stats from './Stats.svelte';
	import { prefs } from './prefs.svelte.js';

	let { active } = $props();
	let items = $state([]), over = $state(false), input, worker, run = 0, seq = 0, busy = false;
	const format = $derived(prefs.aformat), level = $derived(prefs.alevel);
	$effect(() => { prefs.aformat; prefs.alevel; const t = setTimeout(() => worker && redo(), 50); return () => clearTimeout(t); });
	$effect(() => {
		queue['audio'] = items.map((i) => ({ name: i.file.name, ready: !!i.blob, error: i.error, save: () => save(i.blob, name(i)) }));
	});
	const done = $derived(items.filter((i) => i.blob));
	const anim = $derived({ duration: prefs.calm ? 0 : 400 });
	const size = (b) => (b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' kb' : (b / 1e6).toFixed(1) + ' mb');
	const name = (i) => i.file.name.replace(/\.\w+$/, '') + (prefs.suffix ? '-dunk' : '') + '.' + i.ext;

	async function next() {
		const i = !busy && items.find((i) => !i.blob && !i.error);
		if (!i) return;
		busy = true;
		const job = run;
		try {
			// decoding here resamples everything to 44.1 khz
			const a = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await i.file.arrayBuffer());
			const ch = Array.from({ length: Math.min(2, a.numberOfChannels) }, (_, n) => a.getChannelData(n).slice());
			if (job !== run) { busy = false; return next(); }
			i.ext = format;
			worker.postMessage({ id: [i.id, job], ch, rate: a.sampleRate, format, level }, ch.map((c) => c.buffer));
		} catch {
			i.error = true;
			busy = false;
			next();
		}
	}
	function redo() { run++; for (const i of items) { i.blob = null; i.error = false; } next(); }
	function add(list) {
		for (const file of list)
			if (file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(file.name))
				items.push({ id: ++seq, file, blob: null, error: false, ext: format });
		next();
	}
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
			const [id, job] = data.id;
			const i = items.find((i) => i.id === id);
			if (i && job === run) { i.blob = data.blob ?? null; i.error = !!data.error; if (prefs.autosave && i.blob && !i.auto) { i.auto = true; save(i.blob, name(i)); } }
			busy = false;
			next();
		};
		return () => worker.terminate();
	});
</script>

<svelte:window
	ondragover={(e) => { e.preventDefault(); over = active; }}
	ondragleave={(e) => { if (!e.relatedTarget) over = false; }}
	ondrop={(e) => { e.preventDefault(); over = false; if (active) add(e.dataTransfer.files); }} />

<div class="tool">
	<section>
		<button class={['drop', { over }]} onclick={() => input.click()}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path class="arrow" d="M12 15V4M7 9l5-5 5 5" /><path d="M4 15v5h16v-5" /></svg>
			<span class="wide">drop audio or click to pick</span><span class="narrow">tap to pick audio</span>
			<small>mp3, wav, ogg, m4a or flac</small>
		</button>
		<input bind:this={input} type="file" multiple accept="audio/*,.flac" hidden onchange={() => { add(input.files); input.value = ''; }} />
		<ul>
			{#each items as i (i.id)}
				<li class={{ busy: !i.blob && !i.error }} transition:slide={anim}>
					<div class="info">
						<span>{i.file.name}</span>
						<small>{size(i.file.size)} {i.blob ? `to ${size(i.blob.size)} ${i.ext}` : i.error ? "couldn't read this file" : 'converting'}</small>
					</div>
					<button class="icon" disabled={!i.blob} aria-label="download" onclick={() => save(i.blob, name(i))}><svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg></button>
					<button class="icon x" aria-label="remove" onclick={() => (items = items.filter((x) => x !== i))}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
				</li>
			{/each}
		</ul>
		{#if items.length}<button class="clear" transition:slide={anim} onclick={() => (items = [])}>clear all</button>{/if}
	</section>
	<aside>
		<div class="row"><span class="label">convert to</span>
			<div class="seg" style="--n:{['mp3', 'wav', 'ogg'].indexOf(format)};--c:3">
				{#each ['mp3', 'wav', 'ogg'] as f}<button aria-pressed={format === f} onclick={() => (prefs.aformat = f)}>{f}</button>{/each}
			</div>
		</div>
		<div class="row"><span class="label">quality<small>{format === 'wav' ? 'wav is lossless' : 'higher is bigger'}</small></span>
			<div class="seg" style="--n:{level};--c:3">
				{#each ['low', 'mid', 'high'] as l, n}<button disabled={format === 'wav'} aria-pressed={level === n} onclick={() => (prefs.alevel = n)}>{l}</button>{/each}
			</div>
		</div>
		{#if items.length > 1}<button class="all" transition:slide={anim} disabled={!done.length} onclick={zip}>download {done.length} as zip</button>{/if}
		<Stats {items} />
	</aside>
	<div class={['more', { gone: items.length }]}><div><Info kind={'audio'} /></div></div>
</div>
