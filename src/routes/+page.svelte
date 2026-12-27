<script>
	import '@fontsource-variable/space-grotesk';
	import '@fontsource/space-mono';
	import '../app.css';
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import { zipSync } from 'fflate';

	const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
	let items = $state([]), format = $state('webp'), q = $state(82), resize = $state(false), max = $state(1920), fill = $state('#ffffff');
	let over = $state(false), ready = $state(false), worker, input, seq = 0, busy = false;
	const done = $derived(items.filter((i) => i.blob));

	const size = (b) => (b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' kb' : (b / 1e6).toFixed(1) + ' mb');
	const change = (i) => Math.round((i.blob.size / i.file.size - 1) * 100);

	// one file at a time keeps memory low; stale results are thrown away
	function next() {
		if (busy) return;
		const i = items.find((i) => !i.blob && !i.error);
		if (!i) return;
		busy = true;
		worker.postMessage({ id: i.id + ':' + i.v, file: i.file, type: types[format], q, max: resize ? max : 0, fill });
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
		try {
			const s = JSON.parse(localStorage.dunk);
			if (types[s.format]) format = s.format;
			q = s.q ?? q;
		} catch {}
		worker = new Worker(new URL('../lib/worker.js', import.meta.url), { type: 'module' });
		worker.onmessage = ({ data }) => {
			const [id, v] = data.id.split(':').map(Number);
			const i = items.find((i) => i.id === id);
			if (i && i.v === v) { i.blob = data.blob ?? null; i.error = !!data.error; }
			busy = false;
			next();
		};
		ready = true;
		return () => worker.terminate();
	});
	$effect(() => { if (ready) localStorage.dunk = JSON.stringify({ format, q }); });
</script>

<svelte:head><title>dunk</title></svelte:head>
<svelte:window
	onpaste={(e) => add(e.clipboardData.files)}
	ondragover={(e) => { e.preventDefault(); over = true; }}
	ondragleave={(e) => { if (!e.relatedTarget) over = false; }}
	ondrop={(e) => { e.preventDefault(); over = false; add(e.dataTransfer.files); }} />

<main>
	<header><h1>dunk</h1><p>images stay on your device</p></header>

	<button class={['drop', { over }]} onclick={() => input.click()}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M4 15v5h16v-5" /></svg>
		<span>drop images or click to pick</span>
		<small>png, jpg or webp. paste works too</small>
	</button>
	<input bind:this={input} type="file" multiple accept={Object.values(types).join()} hidden onchange={() => { add(input.files); input.value = ''; }} />

	<div class="row">
		<label for="f">convert to</label>
		<div class="seg" id="f" style="--n:{Object.keys(types).indexOf(format)}">
			{#each Object.keys(types) as t}
				<button aria-pressed={format === t} onclick={() => { format = t; redo(); }}>{t}</button>
			{/each}
		</div>
	</div>
	<div class={['row', { off: format === 'png' }]}>
		<label for="q">quality<small>{format === 'png' ? 'png is lossless' : q}</small></label>
		<input id="q" type="range" min="10" max="100" bind:value={q} onchange={redo} disabled={format === 'png'} />
	</div>
	<div class="row">
		<label for="r">resize<small>longest side</small></label>
		<div class="end">
			<input class={['num', { show: resize }]} type="number" min="16" aria-label="pixels" bind:value={max} onchange={redo} disabled={!resize} />
			<button id="r" class="switch" role="switch" aria-checked={resize} aria-label="resize" onclick={() => { resize = !resize; redo(); }}></button>
		</div>
	</div>
	{#if format === 'jpg'}
		<div class="row" transition:slide><label for="c">background<small>for transparent areas</small></label><input id="c" type="color" bind:value={fill} onchange={redo} /></div>
	{/if}

	<ul>
		{#each items as i (i.id)}
			<li transition:slide>
				<img src={i.url} alt="" />
				<div class="info">
					<span>{i.file.name}</span>
					<small>
						{size(i.file.size)}
						{#if i.blob}to {size(i.blob.size)} <em class={{ up: change(i) > 0 }}>{change(i) > 0 ? '+' : ''}{change(i)}%</em>
						{:else}{i.error ? "couldn't read this file" : 'converting'}{/if}
					</small>
				</div>
				<button class="icon" disabled={!i.blob} aria-label="download" onclick={() => save(i.blob, name(i))}><svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg></button>
				<button class="icon" aria-label="remove" onclick={() => remove(i)}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
			</li>
		{/each}
	</ul>

	{#if items.length > 1}
		<button class="all" transition:slide disabled={done.length === 0} onclick={zip}>download {done.length} as zip</button>
	{/if}
</main>
