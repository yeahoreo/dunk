<script>
	import { prefs } from './prefs.svelte.js';
	import { flip } from 'svelte/animate';
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import { zipSync } from 'fflate';

	const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
	let { mode, active } = $props();
	const small = $derived(mode === 'compress');
	let saved = $state({}), items = $state([]), resize = $state(false), max = $state(1920), fill = $state('#ffffff');
	let over = $state(false), worker, input, seq = 0, busy = false;
	const q = $derived(small ? prefs.cq : prefs.q);
	const done = $derived(items.filter((i) => i.blob));

	const size = (b) => (b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' kb' : (b / 1e6).toFixed(1) + ' mb');
	const change = (i) => Math.round((i.blob.size / i.file.size - 1) * 100);

	// one file at a time keeps memory low; stale results are thrown away
	function next() {
		if (busy) return;
		const i = items.find((i) => !i.blob && !i.error);
		if (!i) return;
		busy = true;
		worker.postMessage({ id: i.id + ':' + i.v, file: i.file, type: small ? i.file.type : types[prefs.format], q, small, max: resize ? max : 0, fill: prefs.fill });
	}
	function redo() {
		for (const i of items) { i.v++; i.blob = null; i.error = false; }
		next();
	}
	function add(list) {
		for (const file of list)
			if (Object.values(types).includes(file.type))
				items.push({ id: ++seq, v: 0, file, url: URL.createObjectURL(file), blob: null, error: false });
		next();
	}
	function remove(item) {
		URL.revokeObjectURL(item.url);
		items = items.filter((i) => i !== item);
	}
	const name = (i) => i.file.name.replace(/\.\w+$/, '') + '.' + i.blob.type.split('/')[1].replace('jpeg', 'jpg');
	function save(blob, filename) {
		const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
	}
	async function zip() {
		const files = {};
		for (const i of done) {
			let n = name(i);
			for (let k = 2; files[n]; k++) n = name(i).replace(/(\.\w+)$/, `-${k}$1`);
			files[n] = [new Uint8Array(await i.blob.arrayBuffer()), { level: 0 }];
		}
		save(new Blob([zipSync(files)], { type: 'application/zip' }), 'dunk.zip');
	}

	onMount(() => {
		worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
		worker.onmessage = ({ data }) => {
			const [id, v] = data.id.split(':').map(Number);
			const i = items.find((i) => i.id === id);
			if (i && i.v === v) { i.blob = data.blob ?? null; i.error = !!data.error; }
			busy = false;
			next();
		};
		return () => worker.terminate();
	});
	// re-run a moment after any setting settles
	$effect(() => {
		small ? prefs.cq : [prefs.q, prefs.format, prefs.fill];
		resize; max;
		const t = setTimeout(() => worker && redo(), 200);
		return () => clearTimeout(t);
	});
</script>

<svelte:window
	onpaste={(e) => active && add(e.clipboardData.files)}
	ondragover={(e) => { e.preventDefault(); over = active; }}
	ondragleave={(e) => { if (!e.relatedTarget) over = false; }}
	ondrop={(e) => { e.preventDefault(); over = false; if (active) add(e.dataTransfer.files); }} />

<div class="tool">
<section>
	<button class={['drop', { over }]} onclick={() => input.click()}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path class="arrow" d="M12 15V4M7 9l5-5 5 5" /><path d="M4 15v5h16v-5" /></svg>
		<span>drop images or click to pick</span>
		<small>png, jpg or webp. paste works too</small>
	</button>
	<input bind:this={input} type="file" multiple accept={Object.values(types).join()} hidden onchange={() => { add(input.files); input.value = ''; }} />

	<ul>
		{#each items as i (i.id)}
			<li class={{ busy: !i.blob && !i.error }} animate:flip={{ duration: 300 }} transition:slide>
				<img src={i.url} alt="" />
				<div class="info">
					<span>{i.file.name}</span>
					<small>
						{size(i.file.size)}
						{#if i.blob === i.file}already small
						{:else if i.blob}to {size(i.blob.size)} <em class={{ up: change(i) > 0 }}>{change(i) > 0 ? '+' : ''}{change(i)}%</em>
						{:else}{i.error ? "couldn't read this file" : 'converting'}{/if}
					</small>
				</div>
				<button class="icon" disabled={!i.blob} aria-label="download" onclick={() => { save(i.blob, name(i)); saved[i.id] = true; setTimeout(() => (saved[i.id] = false), 1600); }}><svg viewBox="0 0 24 24" class={['dl', { ok: saved[i.id] }]}><path class="a" pathLength="1" d="M12 4v11M7 10l5 5 5-5" /><path class="t" pathLength="1" d="M6 12l4 4 8-9" /><path d="M5 20h14" /></svg></button>
				<button class="icon x" aria-label="remove" onclick={() => remove(i)}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
			</li>
		{/each}
	</ul>

</section>
<aside>
	{#if !small}
	<div class="row"><span class="label">convert to</span>
		<div class="seg" style="--n:{Object.keys(types).indexOf(prefs.format)};--c:3">
			{#each Object.keys(types) as t}<button aria-pressed={prefs.format === t} onclick={() => (prefs.format = t)}>{t}</button>{/each}
		</div>
	</div>
	{/if}
	<div class="row">
		<label for="q">quality<small>{small ? 'lower is smaller' : prefs.format === 'png' ? 'png is lossless' : 'higher is sharper'}</small></label>
		<input id="q" type="range" min="10" max="100" bind:value={() => q, (v) => (prefs[small ? 'cq' : 'q'] = v)} disabled={!small && prefs.format === 'png'} /><output>{q}</output>
	</div>
	<div class="row">
		<label for="r">resize<small>longest side</small></label>
		<div class="end">
			<input class={['num', { show: resize }]} type="number" min="16" aria-label="pixels" bind:value={max} disabled={!resize} />
			<button id="r" class="switch" role="switch" aria-checked={resize} aria-label="resize" onclick={() => { resize = !resize; }}></button>
		</div>
	</div>
	{#if !small && prefs.format === 'jpg'}
		<div class="row" transition:slide><label for="c">background<small>for transparent areas</small></label><input id="c" type="color" bind:value={prefs.fill} /></div>
	{/if}

	{#if items.length > 1}
		<button class="all" transition:slide disabled={done.length === 0} onclick={zip}>download {done.length} as zip</button>
	{/if}
</aside>
</div>
