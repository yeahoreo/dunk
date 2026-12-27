<script>
	import { slide } from 'svelte/transition';
	import { flip } from 'svelte/animate';
	import { zipSync } from 'fflate';
	import { queue } from './queue.svelte.js';
	import { prefs } from './prefs.svelte.js';
	import { dropped } from './files.js';
	import * as pdf from './pdf.js';

	let { active } = $props();
	const actions = ['merge', 'split', 'to jpg', 'shrink'];
	let files = $state([]), results = $state([]), action = $state('merge'), pages = $state(''), level = $state(1);
	let busy = $state(false), note = $state(''), over = $state(false), input, seq = 0, run = 0;
	const anim = $derived({ duration: prefs.calm ? 0 : 350 });
	const size = (b) => (b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' kb' : (b / 1e6).toFixed(1) + ' mb');

	// old results no longer match once anything changes
	const stale = () => { run++; results = []; note = ''; };
	function add(list) {
		for (const file of list) if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) files.push({ id: ++seq, file });
		stale();
	}
	function move(n, by) {
		const next = [...files];
		next.splice(n + by, 0, ...next.splice(n, 1));
		files = next;
		stale();
	}
	async function start() {
		stale();
		const mine = run;
		busy = true;
		try {
			const list = files.map((f) => f.file);
			let made = [];
			if (action === 'merge') made = await pdf.merge(list);
			else for (const f of list) made.push(...(action === 'split' ? await pdf.split(f, pages) : action === 'to jpg' ? await pdf.toImages(f, level) : await pdf.compress(f, level)));
			if (mine === run) results = made.map((r) => ({ ...r, id: ++seq }));
		} catch (e) {
			note = e.message?.startsWith('no pages') ? e.message : "couldn't read that pdf. is it password protected?";
		}
		busy = false;
	}
	function save(blob, name) {
		const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 30000);
	}
	async function zip() {
		const all = {};
		for (const r of results) all[all[r.name] ? r.id + '-' + r.name : r.name] = [new Uint8Array(await r.blob.arrayBuffer()), { level: 0 }];
		save(new Blob([zipSync(all)], { type: 'application/zip' }), 'dunk.zip');
	}
	$effect(() => { queue.pdf = results.map((r) => ({ name: r.name, ready: true, save: () => save(r.blob, r.name) })); });
</script>

<svelte:window
	ondragover={(e) => { e.preventDefault(); over = active; }}
	ondragleave={(e) => { if (!e.relatedTarget) over = false; }}
	ondrop={(e) => { e.preventDefault(); over = false; if (active) dropped(e.dataTransfer).then(add); }} />

<div class="tool">
	<section>
		<button class={['drop', { over }]} onclick={() => input.click()}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path class="arrow" d="M12 15V4M7 9l5-5 5 5" /><path d="M4 15v5h16v-5" /></svg>
			<span class="wide">drop pdfs or click to pick</span><span class="narrow">tap to pick pdfs</span>
			<small>files stay on your device</small>
		</button>
		<input bind:this={input} type="file" multiple accept=".pdf,application/pdf" hidden onchange={() => { add(input.files); input.value = ''; }} />
		<ul>
			{#each files as f, n (f.id)}
				<li animate:flip={anim} transition:slide={anim}>
					<div class="info"><span>{f.file.name}</span><small>{size(f.file.size)}</small></div>
					{#if action === 'merge' && files.length > 1}
						<button class="icon" aria-label="move up" disabled={n === 0} onclick={() => move(n, -1)}><svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6" /></svg></button>
						<button class="icon" aria-label="move down" disabled={n === files.length - 1} onclick={() => move(n, 1)}><svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6" /></svg></button>
					{/if}
					<button class="icon x" aria-label="remove" onclick={() => { files = files.filter((x) => x !== f); stale(); }}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
				</li>
			{/each}
		</ul>
		{#if results.length}
			<div transition:slide={anim}>
				<h2>ready</h2>
				<ul>
					{#each results as r (r.id)}
						<li>
							<div class="info"><span>{r.name}</span><small>{size(r.blob.size)}{r.same ? ', already small' : ''}</small></div>
							<button class="icon" aria-label="download" onclick={() => save(r.blob, r.name)}><svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg></button>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</section>
	<aside>
		<div class="row stack"><span class="label">action</span>
			<div class="seg" style="--n:{actions.indexOf(action)};--c:4">
				{#each actions as a}<button aria-pressed={action === a} onclick={() => { action = a; stale(); }}>{a}</button>{/each}
			</div>
		</div>
		{#if action === 'split'}
			<div class="row" transition:slide={anim}><label for="pages">pages<small>empty splits every page</small></label><input id="pages" class="text" placeholder="1-3, 5" bind:value={pages} oninput={stale} /></div>
		{:else if action !== 'merge'}
			<div class="row" transition:slide={anim}><span class="label">quality<small>{action === 'shrink' ? 'text becomes an image' : 'higher is sharper'}</small></span>
				<div class="seg" style="--n:{level};--c:3">
					{#each ['low', 'mid', 'high'] as l, n}<button aria-pressed={level === n} onclick={() => { level = n; stale(); }}>{l}</button>{/each}
				</div>
			</div>
		{/if}
		<p class={['note', { show: note }]} aria-live="polite">{note}</p>
		<button class="all" disabled={busy || files.length < (action === 'merge' ? 2 : 1)} onclick={start}>
			{busy ? 'working' : action === 'merge' && files.length < 2 ? 'add two or more' : 'go'}
		</button>
		{#if results.length > 1}<button class="clear" transition:slide={anim} onclick={zip}>download {results.length} as zip</button>{/if}
	</aside>
</div>
