<script>
	import { decode, toPdf, isHeic, isSvg } from './decode.js';
	import Select from './Select.svelte';
	import Roll from './Roll.svelte';
	import Count from './Count.svelte';
	import { queue } from './queue.svelte.js';
	import Details from './Details.svelte';
	import Editor from './Editor.svelte';
	import { rename, dropped } from './files.js';
	import { prefs } from './prefs.svelte.js';
	import { flip } from 'svelte/animate';
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import { zipSync } from 'fflate';

	const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif' };
	const takes = (f) => Object.values(types).includes(f.type) || (mode === 'convert' && (isHeic(f) || isSvg(f)));
	let { mode, active } = $props();
	const resize = $derived(prefs.resize), max = $derived(prefs.max);
	const small = $derived(mode === 'compress');
	let details, folder, editor, skipped = $state(0), peek = $state(null), open = $state(false), cut = $state(50), saved = $state({}), items = $state([]), fill = $state('#ffffff');
	let over = $state(false), worker, input, seq = 0, busy = false;
	const q = $derived(small ? prefs.cq : prefs.q);
	$effect(() => {
		queue[small ? 'compress' : 'images'] = items.map((i) => ({ name: i.file.name, ready: !!i.blob, error: i.error, save: () => save(i.blob, name(i)) }));
	});
	const done = $derived(items.filter((i) => i.blob));

	const size = (b) => (b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' kb' : (b / 1e6).toFixed(1) + ' mb');
	const change = (i) => Math.round((i.blob.size / i.file.size - 1) * 100);

	// one file at a time keeps memory low; stale results are thrown away
	async function next() {
		if (busy) return;
		const i = items.find((i) => !i.blob && !i.error);
		if (!i) return;
		busy = true;
		if (!i.src) {
			try {
				if (isHeic(i.file) || isSvg(i.file)) {
					i.src = await decode(i.file);
					URL.revokeObjectURL(i.url);
					i.url = URL.createObjectURL(i.src);
				} else i.src = i.file;
			} catch {
				i.error = true;
				busy = false;
				return next();
			}
		}
		worker.postMessage({ id: i.id + ':' + i.v, file: $state.snapshot(i.src), type: small ? i.file.type : types[i.to || prefs.format], q, small, max: resize ? max : 0, fill: prefs.fill, edit: $state.snapshot(i.edit), mark: prefs.mark.trim(), pos: prefs.markPos });
	}
	function redo() {
		for (const i of items) { i.v++; i.blob = null; i.error = false; }
		next();
	}
	function add(list) {
		skipped = [...list].filter((f) => !takes(f)).length;
		for (const file of list)
			if (takes(file))
				items.push({ id: ++seq, v: 0, file, url: URL.createObjectURL(file), blob: null, error: false, to: '', edit: null });
		next();
	}
	function one(i) { i.v++; i.blob = null; i.error = false; next(); }
	function clear() { items.forEach((i) => URL.revokeObjectURL(i.url)); items = []; }
	function compare(i) {
		if (!i.blob) return;
		if (peek) URL.revokeObjectURL(peek.after);
		peek = { before: i.url, after: URL.createObjectURL(i.blob), name: i.file.name };
		cut = 50; open = true;
	}
	function key(e) {
		if (e.key === 'Escape') open = false;
		if (active && e.key === 'o' && !e.ctrlKey && !e.metaKey) input.click();
	}
	function drag(e) {
		const box = e.currentTarget.getBoundingClientRect();
		cut = Math.max(0, Math.min(100, ((e.clientX - box.left) / box.width) * 100));
	}
	function remove(item) {
		URL.revokeObjectURL(item.url);
		items = items.filter((i) => i !== item);
	}
	const name = (i) => rename(prefs.pattern, i.file, items.indexOf(i) + 1, i.blob.type.split('/')[1].replace('jpeg', 'jpg'));
	function save(blob, filename) {
		const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 30000);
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

	async function pdf() {
		save(await toPdf(done.map((i) => i.blob)), 'dunk.pdf');
	}

	onMount(() => {
		worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
		worker.onmessage = ({ data }) => {
			const [id, v] = data.id.split(':').map(Number);
			const i = items.find((i) => i.id === id);
			if (i && i.v === v) { i.blob = data.blob ?? null; i.error = !!data.error; if (prefs.autosave && i.blob && !i.auto) { i.auto = true; save(i.blob, name(i)); } }
			busy = false;
			next();
		};
		// a crashed worker must not leave the queue stuck
		worker.onerror = () => { const i = items.find((i) => !i.blob && !i.error); if (i) i.error = true; busy = false; next(); };
		return () => worker.terminate();
	});
	// re-run a moment after any setting settles
	$effect(() => {
		small ? prefs.cq : [prefs.q, prefs.format, prefs.fill];
		resize; max; prefs.mark; prefs.markPos;
		const t = setTimeout(() => worker && redo(), 200);
		return () => clearTimeout(t);
	});
</script>

<svelte:window
	onkeydown={key}
	onpaste={(e) => active && add(e.clipboardData.files)}
	ondragover={(e) => { e.preventDefault(); over = active; }}
	ondragleave={(e) => { if (!e.relatedTarget) over = false; }}
	ondrop={(e) => { e.preventDefault(); over = false; if (active) dropped(e.dataTransfer).then(add); }} />

<Details bind:this={details} />
<Editor bind:this={editor} onapply={(i, edit) => { i.edit = edit; one(i); }} />

<div class="tool">
<section>
	<button class={['drop', { over }]} onclick={() => input.click()}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path class="arrow" d="M12 15V4M7 9l5-5 5 5" /><path d="M4 15v5h16v-5" /></svg>
		<span class="wide">drop images or click to pick</span><span class="narrow">tap to pick images</span>
		<small>{small ? 'png, jpg, webp or avif' : 'png, jpg, webp, avif, heic or svg'}<i class="wide">. paste works too</i></small>
	</button>
	<input bind:this={input} type="file" multiple accept={Object.values(types).join() + (small ? '' : ',.heic,.heif,.svg')} hidden onchange={() => { add(input.files); input.value = ''; }} />

	<button class="folder wide" onclick={() => folder.click()}>or pick a whole folder</button>
	<input bind:this={folder} type="file" webkitdirectory hidden onchange={() => { add(folder.files); folder.value = ''; }} />
	<p class={['note', { show: skipped }]} aria-live="polite">{skipped ? `skipped ${skipped}, that format isn't supported here` : ''}</p>
	<ul>
		{#each items as i (i.id)}
			<li class={{ busy: !i.blob && !i.error }} animate:flip={{ duration: prefs.calm ? 0 : 300 }} transition:slide={{ duration: prefs.calm ? 0 : 400 }}>
				<button class="thumb" disabled={!i.blob || i.edit} aria-label="compare before and after" onclick={() => compare(i)}><img src={i.url} alt="" /></button>
				<div class="info">
					<span>{i.file.name}</span>
					<small>
						{size(i.file.size)}
						{#if i.blob === i.file}already small
						{:else if i.blob}to <Count from={i.file.size} to={i.blob.size} format={size} /> <em class={{ up: change(i) > 0 }}>{change(i) > 0 ? '+' : ''}{change(i)}%</em>
						{:else}{i.error ? "couldn't read this file" : 'converting'}{/if}
					</small>
				</div>
				{#if !small}
					<Select label="format for this file" bind:value={i.to} options={['', ...Object.keys(types)]} onchange={() => one(i)} />
				{/if}
				<button class="icon" disabled={!i.src} aria-label="details" onclick={() => details.show(i)}><svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 11v5M12 8h.01" /></svg></button>
				<button class={['icon', { on: i.edit }]} disabled={!i.src} aria-label="edit" onclick={() => editor.show(i)}><svg viewBox="0 0 24 24"><path d="M7 3v14h14M3 7h14v14" /></svg></button>
				<button class="icon" disabled={!i.blob} aria-label="download" onclick={() => { save(i.blob, name(i)); saved[i.id] = true; setTimeout(() => (saved[i.id] = false), 1600); }}><svg viewBox="0 0 24 24" class={['dl', { ok: saved[i.id] }]}><path class="a" pathLength="1" d="M12 4v11M7 10l5 5 5-5" /><path class="t" pathLength="1" d="M6 12l4 4 8-9" /><path d="M5 20h14" /></svg></button>
				<button class="icon x" aria-label="remove" onclick={() => remove(i)}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
			</li>
		{/each}
	</ul>
	{#if items.length}
		<button class="clear" transition:slide={{ duration: prefs.calm ? 0 : 400 }} onclick={clear}>clear all</button>
	{/if}
	<div class={['peek', { open }]} role="dialog" aria-label="before and after">
		{#if peek}
			<header><span>{peek.name}</span><button class="icon x" aria-label="close" onclick={() => (open = false)}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button></header>
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div class="stage" style="--cut:{cut}%" onpointerdown={drag} onpointermove={(e) => e.buttons && drag(e)}>
				<img src={peek.before} alt="before" /><img class="after" src={peek.after} alt="after" />
				<input type="range" min="0" max="100" step="0.5" aria-label="compare position" bind:value={cut} />
			</div>
			<footer><small>before</small><small>after</small></footer>
		{/if}
	</div>

</section>
<aside>
	{#if !small}
	<div class="row"><span class="label">convert to</span>
		<div class="seg" style="--n:{Object.keys(types).indexOf(prefs.format)};--c:4">
			{#each Object.keys(types) as t}<button aria-pressed={prefs.format === t} onclick={() => (prefs.format = t)}>{t}</button>{/each}
		</div>
	</div>
	{/if}
	<div class="row">
		<label for="q">quality<small>{small ? 'lower is smaller' : prefs.format === 'png' ? 'png is lossless' : 'higher is sharper'}</small></label>
		<input id="q" type="range" min="10" max="100" bind:value={() => q, (v) => (prefs[small ? 'cq' : 'q'] = v)} disabled={!small && prefs.format === 'png'} /><output><Roll value={q} /></output>
	</div>
	<div class="row">
		<label for="r">resize<small>longest side</small></label>
		<div class="end">
			<input class={['num', { show: resize }]} type="number" min="16" aria-label="pixels" bind:value={prefs.max} disabled={!resize} />
			<button id="r" class="switch" role="switch" aria-checked={resize} aria-label="resize" onclick={() => { prefs.resize = !prefs.resize; }}></button>
		</div>
	</div>
	{#if !small && prefs.format === 'jpg'}
		<div class="row" transition:slide={{ duration: prefs.calm ? 0 : 400 }}><label for="c">background<small>for transparent areas</small></label><input id="c" type="color" bind:value={prefs.fill} /></div>
	{/if}

	{#if items.length > 1}
		<button class="all" transition:slide={{ duration: prefs.calm ? 0 : 400 }} disabled={done.length === 0} onclick={zip}>download {done.length} as zip</button>
	{/if}
	{#if !small && done.length}
		<button class="clear" transition:slide onclick={pdf}>save as one pdf</button>
	{/if}
	<div class="row mark"><label for="mk-{mode}">watermark</label><input id="mk-{mode}" class="text" maxlength="60" placeholder="your text" bind:value={prefs.mark} /></div>
	{#if prefs.mark}
		<div class="row" transition:slide><span class="label">position</span>
			<div class="seg" style="--n:{['left', 'center', 'right'].indexOf(prefs.markPos)};--c:3">
				{#each ['left', 'center', 'right'] as o}<button aria-pressed={prefs.markPos === o} onclick={() => (prefs.markPos = o)}>{o}</button>{/each}
			</div>
		</div>
	{/if}
	</aside>
</div>
