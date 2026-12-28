<script>
	import { slide } from 'svelte/transition';
	import { zipSync } from 'fflate';
	import { queue } from './queue.svelte.js';
	import { prefs } from './prefs.svelte.js';

	let open = $state(false);
	const jobs = $derived(Object.entries(queue).flatMap(([group, list]) => list.map((j) => ({ ...j, key: group + j.id }))));
	const ready = $derived(jobs.filter((j) => j.ready));
	const waiting = $derived(jobs.filter((j) => !j.ready && !j.error).length);
	export const close = () => (open = false);

	async function all() {
		const files = {};
		for (const j of ready) {
			const { name, blob } = j.get();
			files[files[name] ? j.key + '-' + name : name] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }];
		}
		const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([zipSync(files)])), download: 'dunk.zip' });
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 30000);
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && close()} />

<button class="qbtn show" aria-label="processing queue" aria-expanded={open} onclick={() => (open = !open)}>
	<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h9" /></svg>
	{#if jobs.length}<small>{waiting || jobs.length}</small>{/if}
</button>
<div class={['queue', { open }]}>
	<h2>queue</h2>
	{#each jobs as j (j.key)}
		<div class="job" transition:slide={{ duration: prefs.calm ? 0 : 300 }}>
			<span>{j.name}</span>
			{#if j.ready}<button onclick={j.save}>save</button>
			{:else}<small>{j.error ? 'failed' : j.progress ? Math.round(j.progress * 100) + '%' : 'working'}</small>{/if}
			{#if j.remove}<button aria-label="remove" onclick={j.remove}>{j.ready || j.error ? '×' : 'cancel'}</button>{/if}
			{#if !j.ready && !j.error}<i class={{ busy: !j.progress }} style="--p:{j.progress ?? 0.4}"></i>{/if}
		</div>
	{:else}
		<div class="empty">
			<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="6.5" /><path d="M9.500 8h.01M14.500 8h.01M10 11.500q2 1.500 4 0M3 18q2.250-2 4.500 0t4.500 0t4.500 0t4.500 0" /></svg>
			<p>nothing here yet, just you and the cookie.</p>
		</div>
	{/each}
	{#if ready.length > 1}<button class="all" onclick={all}>download all {ready.length}</button>{/if}
</div>
